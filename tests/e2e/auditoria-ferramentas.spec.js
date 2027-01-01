// Auditoria de ponta a ponta do blog: SSR/CLS de todos os artigos publicados e
// comportamento de todos os miniaplicativos embutidos (ver CLAUDE.md, seções
// 19 e 20). Artigos e ferramentas são descobertos em runtime pela API/HTML —
// um artigo novo com `id="ferramenta-*"` entra na auditoria sem mexer aqui.
//
// O contador POST /ferramenta-uso é interceptado no navegador: rodar a suíte
// contra produção não polui as métricas do /admin.
const { test, expect } = require('@playwright/test');

/* Bloco da ferramenta de estresse migratório, com o script dela (fixture mínima do teste "fallback sem SSR"; texto igual ao publicado). */
const BLOCO_FERRAMENTA_ESTRESSE = `<div class="ferramenta-embutida" id="ferramenta-estresse-migratorio">
  <h3>Termômetro de Estresse Migratório</h3>
  <p class="ferramenta-embutida__intro">Seis afirmações sobre o processo de adaptação a um novo país ou cultura, escala de 1 (nunca) a 5 (quase sempre).</p>
  
      <fieldset class="campo">
        <legend>Sinto saudade intensa que interfere no meu dia a dia</legend>
        <div class="opcoes">
          <label class="opcao"><input type="radio" name="em2-saudade" value="1"><span>1</span></label>
          <label class="opcao"><input type="radio" name="em2-saudade" value="2"><span>2</span></label>
          <label class="opcao"><input type="radio" name="em2-saudade" value="3"><span>3</span></label>
          <label class="opcao"><input type="radio" name="em2-saudade" value="4"><span>4</span></label>
          <label class="opcao"><input type="radio" name="em2-saudade" value="5"><span>5</span></label>
        </div>
      </fieldset>

      <fieldset class="campo">
        <legend>Tenho dificuldade de me sentir "em casa" no lugar onde estou agora</legend>
        <div class="opcoes">
          <label class="opcao"><input type="radio" name="em2-pertencimento" value="1"><span>1</span></label>
          <label class="opcao"><input type="radio" name="em2-pertencimento" value="2"><span>2</span></label>
          <label class="opcao"><input type="radio" name="em2-pertencimento" value="3"><span>3</span></label>
          <label class="opcao"><input type="radio" name="em2-pertencimento" value="4"><span>4</span></label>
          <label class="opcao"><input type="radio" name="em2-pertencimento" value="5"><span>5</span></label>
        </div>
      </fieldset>

      <fieldset class="campo">
        <legend>Sinto que preciso provar meu valor constantemente no novo ambiente</legend>
        <div class="opcoes">
          <label class="opcao"><input type="radio" name="em2-provar-valor" value="1"><span>1</span></label>
          <label class="opcao"><input type="radio" name="em2-provar-valor" value="2"><span>2</span></label>
          <label class="opcao"><input type="radio" name="em2-provar-valor" value="3"><span>3</span></label>
          <label class="opcao"><input type="radio" name="em2-provar-valor" value="4"><span>4</span></label>
          <label class="opcao"><input type="radio" name="em2-provar-valor" value="5"><span>5</span></label>
        </div>
      </fieldset>

      <fieldset class="campo">
        <legend>A barreira de idioma ou cultural me deixa exausto(a) socialmente</legend>
        <div class="opcoes">
          <label class="opcao"><input type="radio" name="em2-barreira" value="1"><span>1</span></label>
          <label class="opcao"><input type="radio" name="em2-barreira" value="2"><span>2</span></label>
          <label class="opcao"><input type="radio" name="em2-barreira" value="3"><span>3</span></label>
          <label class="opcao"><input type="radio" name="em2-barreira" value="4"><span>4</span></label>
          <label class="opcao"><input type="radio" name="em2-barreira" value="5"><span>5</span></label>
        </div>
      </fieldset>

      <fieldset class="campo">
        <legend>Sinto que perdi parte da minha identidade ao migrar</legend>
        <div class="opcoes">
          <label class="opcao"><input type="radio" name="em2-identidade" value="1"><span>1</span></label>
          <label class="opcao"><input type="radio" name="em2-identidade" value="2"><span>2</span></label>
          <label class="opcao"><input type="radio" name="em2-identidade" value="3"><span>3</span></label>
          <label class="opcao"><input type="radio" name="em2-identidade" value="4"><span>4</span></label>
          <label class="opcao"><input type="radio" name="em2-identidade" value="5"><span>5</span></label>
        </div>
      </fieldset>

      <fieldset class="campo">
        <legend>Tenho dificuldade de acessar apoio social como tinha antes</legend>
        <div class="opcoes">
          <label class="opcao"><input type="radio" name="em2-apoio-social" value="1"><span>1</span></label>
          <label class="opcao"><input type="radio" name="em2-apoio-social" value="2"><span>2</span></label>
          <label class="opcao"><input type="radio" name="em2-apoio-social" value="3"><span>3</span></label>
          <label class="opcao"><input type="radio" name="em2-apoio-social" value="4"><span>4</span></label>
          <label class="opcao"><input type="radio" name="em2-apoio-social" value="5"><span>5</span></label>
        </div>
      </fieldset>

  <p class="erro" id="em2-erro" role="alert"></p>
  <button type="button" class="botao botao--primario" id="em2-calcular">Calcular meu nível de estresse migratório</button>

  <div class="ferramenta-embutida__resultado" id="em2-resultado" hidden>
    <h4 id="em2-resultado-titulo"></h4>
    <p id="em2-resultado-texto"></p>
    <p class="ferramenta-embutida__aviso">Ferramenta educativa de autoavaliação. Não substitui consulta, diagnóstico ou acompanhamento por profissional habilitado.</p>
    <div class="ferramenta-embutida__acao">
      <a class="botao botao--vazado" href="/?tipo=particular#contato-servicos">Falar sobre mentoria individual</a>
    </div>
  </div>
</div>
<script>
(function () {
  var fatores = ['saudade', 'pertencimento', 'provar-valor', 'barreira', 'identidade', 'apoio-social'];
  var botao = document.getElementById('em2-calcular');
  if (!botao) return;
  botao.addEventListener('click', function () {
    var erro = document.getElementById('em2-erro');
    var soma = 0, faltando = false;
    for (var i = 0; i < fatores.length; i++) {
      var m = document.querySelector('input[name="em2-' + fatores[i] + '"]:checked');
      if (!m) { faltando = true; break; }
      soma += parseInt(m.value, 10);
    }
    if (faltando) { erro.textContent = 'Responda os 6 itens para calcular o resultado.'; return; }
    erro.textContent = '';
    var resultado = document.getElementById('em2-resultado');
    var titulo = document.getElementById('em2-resultado-titulo');
    var texto = document.getElementById('em2-resultado-texto');
    resultado.classList.remove('nivel-alto', 'nivel-atencao');
    if (soma <= 12) {
      titulo.textContent = 'Adaptação em curso estável (pontuação ' + soma + ' de 30)';
      texto.textContent = 'Os sinais avaliados indicam um processo de adaptação relativamente estável hoje. É normal que esses sinais oscilem em datas simbólicas ou períodos de mudança adicional.';
    } else if (soma <= 21) {
      resultado.classList.add('nivel-atencao');
      titulo.textContent = 'Sinais de estresse migratório (pontuação ' + soma + ' de 30)';
      texto.textContent = 'Existem sinais de desgaste ligados à adaptação que merecem atenção — reconstruir rede de apoio social no novo ambiente costuma ser o fator com mais impacto.';
    } else {
      resultado.classList.add('nivel-alto');
      titulo.textContent = 'Estresse migratório relevante (pontuação ' + soma + ' de 30)';
      texto.textContent = 'A pontuação indica sinais acumulados de estresse ligado ao processo migratório. Este resultado é educativo, não um diagnóstico — migrar é uma das experiências mais desafiadoras que existem, e buscar apoio não é sinal de que a adaptação "deveria" ter sido mais fácil.';
    }
    resultado.hidden = false;
    resultado.scrollIntoView({ behavior: 'smooth', block: 'center' });
    fetch('/api/artigos/estresse-migratorio-adaptacao-cultural/ferramenta-uso', { method: 'POST' }).catch(function () {});
  });
})();
</script>`;


const LOTES_ARTIGOS = 6;
const LOTES_FERRAMENTAS = 3;
const CLS_MAXIMO = 0.1;

// Valores esperados das calculadoras numéricas com as entradas usadas abaixo
// (50 colaboradores × R$ 4.000; simulador com os valores padrão do formulário).
const VALOR_ESPERADO = {
  'ferramenta-presenteismo': '264.000',
  'ferramenta-simulador-roi': '243.000',
};

async function listarSlugs(request) {
  const slugs = [];
  for (let pagina = 1; ; pagina++) {
    const resposta = await request.get(`/api/artigos?pagina=${pagina}&limite=24`);
    expect(resposta.ok(), 'GET /api/artigos').toBeTruthy();
    const { itens, paginacao } = await resposta.json();
    itens.forEach((a) => slugs.push(a.slug));
    if (!itens.length || pagina >= paginacao.paginas) break;
  }
  return slugs;
}

async function listarSlugsComFerramenta(request) {
  const slugs = await listarSlugs(request);
  const comFerramenta = [];
  for (const slug of slugs) {
    const html = await (await request.get(`/artigo/${slug}`)).text();
    if (/id="ferramenta-[a-z0-9-]+"/.test(html)) comFerramenta.push(slug);
  }
  return comFerramenta;
}

const lote = (lista, i, total) => lista.filter((_, k) => k % total === i);

// Captura, além do total de CLS, os elementos responsáveis pelos deslocamentos (LayoutShift.sources),
// com seletor e posição antes/depois. O limite de CLS não muda: isto só explica a falha quando ela ocorre.
async function observarCls(page) {
  await page.addInitScript(() => {
    window.__cls = 0;
    window.__clsFontes = [];
    const seletor = (n) => {
      if (!n || !n.tagName) return 'desconhecido';
      const id = n.id ? `#${n.id}` : '';
      const classes = typeof n.className === 'string' && n.className.trim() ? `.${n.className.trim().split(/\s+/).slice(0, 2).join('.')}` : '';
      return `${n.tagName.toLowerCase()}${id}${classes}`;
    };
    const caixa = (r) => (r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null);
    new PerformanceObserver((lista) => {
      for (const e of lista.getEntries()) {
        if (e.hadRecentInput) continue;
        window.__cls += e.value;
        if (e.value >= 0.005) {
          window.__clsFontes.push({
            valor: +e.value.toFixed(4),
            t: Math.round(e.startTime),
            fontes: (e.sources || []).slice(0, 3).map((s) => ({ seletor: seletor(s.node), antes: caixa(s.previousRect), depois: caixa(s.currentRect) })),
          });
        }
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
}

/* ------------------------------- Artigos -------------------------------- */

test.describe('Artigos — SSR, CLS e layout (mobile)', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

  for (let i = 0; i < LOTES_ARTIGOS; i++) {
    test(`lote ${i + 1}/${LOTES_ARTIGOS}`, async ({ page, request }) => {
      const slugs = lote(await listarSlugs(request), i, LOTES_ARTIGOS);
      await observarCls(page);
      const errosJs = [];
      page.on('pageerror', (e) => errosJs.push(e.message));

      for (const slug of slugs) {
        errosJs.length = 0;
        const resposta = await page.goto(`/artigo/${slug}`, { waitUntil: 'load' });
        expect.soft(resposta.status(), `${slug}: status`).toBe(200);
        const html = await resposta.text();
        expect.soft(html, `${slug}: corpo pré-renderizado (data-ssr)`).toMatch(/<article[^>]*data-ssr="1"/);
        expect.soft(html, `${slug}: JSON-LD`).toContain('application/ld+json');
        await page.waitForTimeout(1000);

        const dom = await page.evaluate(() => {
          const capa = document.querySelector('.artigo-capa img');
          return {
            h1: !!document.querySelector('h1')?.textContent.trim(),
            capaSemDimensoes: capa ? !(capa.getAttribute('width') && capa.getAttribute('height')) : false,
            overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
            cls: window.__cls,
            fontes: window.__clsFontes.sort((a, b) => b.valor - a.valor).slice(0, 3),
          };
        });
        expect.soft(dom.h1, `${slug}: h1`).toBe(true);
        expect.soft(dom.capaSemDimensoes, `${slug}: capa sem width/height`).toBe(false);
        expect.soft(dom.overflowX, `${slug}: rolagem horizontal no mobile`).toBe(false);
        expect.soft(dom.cls, `${slug}: CLS ${dom.cls.toFixed(4)} (limite ${CLS_MAXIMO}) · maiores deslocamentos: ${JSON.stringify(dom.fontes)}`).toBeLessThan(CLS_MAXIMO);
        expect.soft(errosJs, `${slug}: erros de JS`).toEqual([]);
      }
    });
  }
});

/* ---------------------------- Miniaplicativos ---------------------------- */

async function lerResultado(page, raiz) {
  return page.evaluate((raiz) => {
    const c = document.getElementById(raiz);
    const res = c.querySelector('.ferramenta-embutida__resultado');
    const texto = res.innerText.replace(/\u00a0/g, ' ');
    const pontos = texto.match(/(\d+)\s+de\s+(\d+)/);
    return {
      visivel: !res.hidden && res.offsetHeight > 0,
      nivel: res.classList.contains('nivel-alto') ? 'alto' : res.classList.contains('nivel-atencao') ? 'atencao' : 'base',
      pontos: pontos ? Number(pontos[1]) : null,
      texto,
      erro: (c.querySelector('.erro')?.textContent || '').trim(),
    };
  }, raiz);
}

/** Marca a 1ª, a do meio ou a última opção de cada grupo; devolve a soma esperada. */
async function preencher(page, raiz, modo) {
  return page.evaluate(({ raiz, modo }) => {
    const c = document.getElementById(raiz);
    const grupos = {};
    c.querySelectorAll('input[type=radio]').forEach((i) => (grupos[i.name] ||= []).push(i));
    let soma = 0;
    for (const lista of Object.values(grupos)) {
      const escolhido = modo === 'min' ? lista[0] : modo === 'max' ? lista.at(-1) : lista[Math.floor(lista.length / 2)];
      escolhido.checked = true;
      soma += Number(escolhido.value) || 0;
    }
    const checks = [...c.querySelectorAll('input[type=checkbox]')];
    checks.forEach((i, k) => { i.checked = modo === 'max' || (modo === 'mid' && k < checks.length / 2); });
    if (checks.length) soma = checks.filter((i) => i.checked).length;
    c.querySelectorAll('input[type=number]').forEach((i) => {
      if (!i.value) i.value = /colab/.test(i.id) ? 50 : /salario/.test(i.id) ? 4000 : 10;
    });
    return soma;
  }, { raiz, modo });
}

async function auditarFerramenta(page, slug) {
  const usos = [];
  await page.route('**/ferramenta-uso', (rota) => {
    usos.push(rota.request().method());
    rota.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  const errosJs = [];
  page.on('pageerror', (e) => errosJs.push(e.message));
  await page.goto(`/artigo/${slug}`, { waitUntil: 'load' });

  const raiz = await page.evaluate(() => document.querySelector('[id^="ferramenta-"]').id);
  const tipo = await page.evaluate((id) => {
    const c = document.getElementById(id);
    return c.querySelector('input[type=radio]') ? 'radio' : c.querySelector('input[type=checkbox]') ? 'checklist' : 'numerico';
  }, raiz);
  const botao = page.locator(`#${raiz} button[id$="-calcular"]`);
  const rotulo = `${slug} (${raiz})`;

  // Envio incompleto é bloqueado e não conta uso.
  const temCampoVazio = await page.evaluate((id) =>
    [...document.querySelectorAll(`#${id} input[type=number]`)].some((i) => !i.value), raiz);
  if (tipo === 'radio' || temCampoVazio) {
    await botao.click();
    const r = await lerResultado(page, raiz);
    expect.soft(r.visivel, `${rotulo}: resultado com respostas faltando`).toBe(false);
    expect.soft(r.erro, `${rotulo}: mensagem de erro`).not.toBe('');
    expect.soft(usos.length, `${rotulo}: uso contado sem resultado`).toBe(0);
  }

  const niveis = [];
  for (const modo of tipo === 'numerico' ? ['min'] : ['min', 'mid', 'max']) {
    const antes = usos.length;
    const esperado = await preencher(page, raiz, modo);
    await botao.click();
    const r = await lerResultado(page, raiz);
    niveis.push(r.nivel);
    expect.soft(r.visivel, `${rotulo} [${modo}]: resultado visível`).toBe(true);
    if (r.pontos !== null && tipo !== 'numerico') {
      expect.soft(r.pontos, `${rotulo} [${modo}]: pontuação`).toBe(esperado);
    }
    expect.soft(r.texto, `${rotulo} [${modo}]: disclaimer no resultado`).toMatch(/n(ão|em) substitui/i);
    expect.soft(usos.length - antes, `${rotulo} [${modo}]: POST /ferramenta-uso`).toBe(1);
    if (VALOR_ESPERADO[raiz]) {
      expect.soft(r.texto, `${rotulo}: valor calculado`).toContain(VALOR_ESPERADO[raiz]);
    }
  }
  if (tipo !== 'numerico') {
    expect.soft(new Set(niveis).size, `${rotulo}: níveis de resultado variam (${niveis})`).toBeGreaterThan(1);
  }

  // CTA leva à Home, na âncora certa e com o tipo de atendimento pré-marcado.
  const cta = page.locator(`#${raiz} .ferramenta-embutida__acao a`).first();
  const href = await cta.getAttribute('href');
  expect.soft(href, `${rotulo}: CTA`).toMatch(/^\/(\?tipo=(particular|consultoria-empresa))?#(contato-servicos|agendar)$/);
  await Promise.all([page.waitForURL((u) => u.pathname === '/'), cta.click()]);
  await page.waitForTimeout(1500);
  const destino = await page.evaluate(() => {
    const alvo = document.getElementById(location.hash.slice(1));
    const r = alvo?.getBoundingClientRect();
    return {
      tipo: new URLSearchParams(location.search).get('tipo'),
      alvoNaTela: !!r && r.top < innerHeight && r.bottom > 0,
    };
  });
  expect.soft(destino.alvoNaTela, `${rotulo}: Home rolou até o contato por e-mail`).toBe(true);
  expect.soft(errosJs, `${rotulo}: erros de JS`).toEqual([]);
}

test.describe('Miniaplicativos — cálculo, salvaguardas e CTA', () => {
  for (let i = 0; i < LOTES_FERRAMENTAS; i++) {
    test(`lote ${i + 1}/${LOTES_FERRAMENTAS}`, async ({ browser, request }) => {
      const slugs = lote(await listarSlugsComFerramenta(request), i, LOTES_FERRAMENTAS);
      expect(slugs.length, 'nenhuma ferramenta encontrada').toBeGreaterThan(0);
      for (const slug of slugs) {
        const contexto = await browser.newContext({ viewport: { width: 1280, height: 900 } });
        await auditarFerramenta(await contexto.newPage(), slug);
        await contexto.close();
      }
    });
  }

  test('salvaguardas de crise (CVV 188 / SAMU 192) no nível alto', async ({ page }) => {
    const obrigatorias = [
      'dependencia-quimica-comportamental-sinais',
      'ansiedade-social-medo-julgamento',
      'depressao-pos-parto-ansiedade-perinatal',
      'sinais-alerta-comportamentais-jovens',
    ];
    await page.route('**/ferramenta-uso', (r) => r.fulfill({ status: 200, body: '{"ok":true}' }));
    for (const slug of obrigatorias) {
      await page.goto(`/artigo/${slug}`);
      const raiz = await page.evaluate(() => document.querySelector('[id^="ferramenta-"]').id);
      await preencher(page, raiz, 'max');
      await page.click(`#${raiz} button[id$="-calcular"]`);
      const r = await lerResultado(page, raiz);
      expect.soft(r.nivel, `${slug}: nível alto`).toBe('alto');
      expect.soft(r.texto, `${slug}: CVV 188`).toContain('188');
      expect.soft(r.texto, `${slug}: SAMU 192`).toContain('192');
    }
  });

  test('ferramenta funciona também no fallback sem SSR', async ({ page }) => {
    const slug = 'estresse-migratorio-adaptacao-cultural';
    // Shell estático cru, sem data-ssr — o mesmo HTML servido quando o SSR não consegue consultar o banco.
    // (Slug inexistente agora devolve 404 de verdade; o shell vem direto do arquivo estático.)
    const shell = await (await page.request.get('/artigo.html')).text();
    // O shell estático não busca o artigo por API: o bloco da ferramenta entra no próprio HTML servido (fixture do teste).
    const shellComBloco = shell.replace('</body>', `<div class="artigo-corpo">${BLOCO_FERRAMENTA_ESTRESSE}</div></body>`);
    await page.route(new RegExp(`/artigo/${slug}$`), (r) => r.fulfill({ contentType: 'text/html', body: shellComBloco }));
    // Ordem do Dr. (31/12, decisão 38): mockar a rota da API do artigo neste teste, sem mexer no produto.
    // Fixture = resposta pública de /api/artigos/<slug> copiada uma vez (texto publicado, sem alteração).
    const fixture = {
      artigo: {
        slug, titulo: 'Estresse migratório', resumo: 'Fixture mínima do teste de fallback sem SSR.',
        conteudo: `<div class="artigo-corpo">${BLOCO_FERRAMENTA_ESTRESSE}</div>`,
        categoria: 'Migrantes & Expatriados', tags: [], publicado: true, status: 'publicado',
        tempoLeitura: 5, narracaoEstado: 'pendente', autor: { nome: 'Dr. Antônio Felipe' },
      },
      relacionados: [],
    };
    await page.route(`**/api/artigos/${slug}`, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fixture) }));
    const usos = [];
    await page.route('**/ferramenta-uso', (r) => { usos.push(1); r.fulfill({ status: 200, body: '{"ok":true}' }); });
    await page.goto(`/artigo/${slug}`);
    const raiz = 'ferramenta-estresse-migratorio';
    await page.waitForSelector(`#${raiz} button[id$="-calcular"]`);
    expect(await page.evaluate(() => document.querySelector('article')?.dataset.ssr)).toBeUndefined();
    await preencher(page, raiz, 'max');
    await page.click(`#${raiz} button[id$="-calcular"]`);
    expect((await lerResultado(page, raiz)).visivel).toBe(true);
    expect(usos).toHaveLength(1);
  });
});

/* ------------------- Checklist de Sobrecarga: CTAs e cuidado ------------------- */

test.describe('Checklist de Sobrecarga — CTAs e mensagem de cuidado', () => {
  const SLUG = 'ansiedade-corporativa-sintomas-tratamento';
  const RAIZ = 'ferramenta-checklist-sobrecarga';

  async function calcularCom(page, marcados) {
    await page.evaluate(({ raiz, marcados }) => {
      document.querySelectorAll(`#${raiz} input[type=checkbox]`).forEach((i, k) => { i.checked = k < marcados; });
    }, { raiz: RAIZ, marcados });
    await page.click('#cs-calcular');
    return page.evaluate(() => {
      const cuidado = document.getElementById('cs-cuidado');
      const res = document.getElementById('cs-resultado');
      // Contraste WCAG AA de cada texto visível do resultado contra o fundo real.
      const rgb = (c) => c.match(/[\d.]+/g).map(Number);
      const lum = (c) => {
        const [r, g, b] = rgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const fundo = (el) => {
        for (let e = el; e; e = e.parentElement) {
          const c = getComputedStyle(e).backgroundColor;
          const v = rgb(c);
          if (v.length < 4 || v[3] > 0) return c;
        }
        return 'rgb(255, 255, 255)';
      };
      const reprovados = [...res.querySelectorAll('h4, p, a')]
        .filter((el) => el.offsetParent !== null && !el.closest('[hidden]') && el.textContent.trim())
        .map((el) => {
          const cs = getComputedStyle(el);
          const [a, b] = [lum(cs.color), lum(fundo(el))];
          const razao = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          const grande = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700);
          return razao >= (grande ? 3 : 4.5) ? null : `${el.className || el.tagName} ${razao.toFixed(2)}:1`;
        })
        .filter(Boolean);
      return {
        titulo: res.querySelector('h4').textContent,
        texto: document.getElementById('cs-resultado-texto').textContent,
        alto: res.classList.contains('nivel-alto'),
        atencao: res.classList.contains('nivel-atencao'),
        cuidadoVisivel: !cuidado.hidden && cuidado.offsetHeight > 0,
        reprovados,
      };
    });
  }

  // Faixas do próprio checklist: 0–2 pontuais (base), 3–5 atenção (âmbar),
  // 6–8 e 9–10 nível alto (terracota + mensagem de cuidado).
  const FRASE_ATENCAO = 'Pequenos ajustes na rotina e uma conversa com um profissional podem evitar que isso se agrave.';
  for (const [marcados, faixa] of [[0, 'base'], [2, 'base'], [3, 'atencao'], [5, 'atencao'], [6, 'alto'], [8, 'alto'], [9, 'alto'], [10, 'alto']]) {
    test(`${marcados} itens marcados → faixa ${faixa}`, async ({ page }) => {
      await page.route('**/ferramenta-uso', (r) => r.fulfill({ status: 200, body: '{"ok":true}' }));
      await page.goto(`/artigo/${SLUG}`);
      const r = await calcularCom(page, marcados);
      expect(r.titulo).toContain(`${marcados} de 10`);
      expect(r.alto, 'visual nivel-alto').toBe(faixa === 'alto');
      expect(r.atencao, 'visual nivel-atencao').toBe(faixa === 'atencao');
      expect(r.cuidadoVisivel, 'mensagem de cuidado').toBe(faixa === 'alto');
      expect(r.texto.includes(FRASE_ATENCAO), 'frase da faixa intermediária').toBe(faixa === 'atencao');
      // A versão longa repetia "merecem atenção" do texto original da faixa.
      expect(r.texto, 'frase longa antiga removida').not.toContain('Alguns sinais de sobrecarga merecem atenção');
      expect(r.reprovados, 'contraste WCAG AA').toEqual([]);
    });
  }

  test('mensagem de cuidado: CVV 188 (tel:), chat cvv.org.br em nova aba, SAMU 192, sem ícone', async ({ page }) => {
    await page.route('**/ferramenta-uso', (r) => r.fulfill({ status: 200, body: '{"ok":true}' }));
    await page.goto(`/artigo/${SLUG}`);
    await calcularCom(page, 10);
    const c = await page.evaluate(() => {
      const el = document.getElementById('cs-cuidado');
      const tel = el.querySelector('a[href="tel:188"]');
      const cvv = el.querySelector('a[href="https://cvv.org.br"]');
      return {
        texto: el.textContent,
        tel: tel?.textContent,
        cvv: cvv?.textContent,
        cvvAlvo: cvv?.getAttribute('target'),
        cvvRel: cvv?.getAttribute('rel') || '',
        icones: el.querySelectorAll('svg, img').length,
      };
    });
    expect(c.tel).toBe('188');
    expect(c.cvv).toBe('cvv.org.br');
    expect(c.cvvAlvo).toBe('_blank');
    expect(c.cvvRel).toContain('noopener');
    expect(c.texto).toContain('192 (SAMU)');
    expect(c.texto).toContain('você não precisa lidar com isso sozinho');
    expect(c.icones).toBe(0);
  });

  for (const [rotulo, seletor, tipo] of [
    ['principal', '#cs-resultado .ferramenta-embutida__acao .botao--primario', 'particular'],
    ['secundário', '#cs-resultado .ferramenta-embutida__acao .ferramenta-embutida__secundario', 'consultoria-empresa'],
  ]) {
    test(`CTA ${rotulo} → Home com ?tipo=${tipo} pré-marcado, sem contar uso extra`, async ({ page }) => {
      const usos = [];
      await page.route('**/ferramenta-uso', (r) => { usos.push(1); r.fulfill({ status: 200, body: '{"ok":true}' }); });
      await page.goto(`/artigo/${SLUG}`);
      await calcularCom(page, 1);
      expect(usos, 'um uso por cálculo').toHaveLength(1);

      const cta = page.locator(seletor);
      await expect(cta).toHaveAttribute('href', `/?tipo=${tipo}#contato-servicos`);
      if (rotulo === 'principal') await expect(cta).toHaveText('Solicitar consulta de orientação');
      else await expect(cta).toHaveText('Sua equipe está assim? Conheça a consultoria para empresas');

      await Promise.all([page.waitForURL((u) => u.pathname === '/'), cta.click()]);
      await page.waitForTimeout(1200);
      expect(usos, 'clique no CTA não conta uso').toHaveLength(1);
    });
  }
});

/* --------------------------------- Blog ---------------------------------- */

test.describe('Blog — barra de filtros', () => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1366, height: 900 }]) {
    test(`linha única, sem CLS em 4G lento (${viewport.width}px)`, async ({ page, context }) => {
      await page.setViewportSize(viewport);
      // Rede lenta faz a fonte chegar depois da 1ª pintura — é aí que a troca
      // de fonte reorganizava a barra de filtros.
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8,
      });
      await observarCls(page);
      await page.goto('/blog', { waitUntil: 'load', timeout: 60_000 });
      await page.waitForTimeout(2500);
      const r = await page.evaluate(() => {
        const filtros = document.getElementById('filtros');
        const topos = new Set([...filtros.querySelectorAll('.filtro')].map((b) => b.offsetTop));
        return {
          linhas: topos.size,
          overflowPagina: document.documentElement.scrollWidth > window.innerWidth + 1,
          cls: window.__cls,
        };
      });
      expect(r.linhas, 'filtros em uma linha só').toBe(1);
      expect(r.overflowPagina, 'rolagem horizontal da página').toBe(false);
      expect(r.cls, 'CLS do /blog').toBeLessThan(CLS_MAXIMO);
    });
  }
});

test.describe('Link da bio e reescritas importadas', () => {
  test('/instagram lista, pré-renderizado, os artigos dos posts mais recentes', async ({ page }) => {
    const resp = await page.goto('/instagram');
    expect(resp.status()).toBe(200);
    const lista = page.locator('#lista-instagram');
    await expect(lista).toHaveAttribute('data-ssr', '1');
    const links = lista.locator('a.artigo-cartao');
    expect(await links.count()).toBeGreaterThan(0);
    await expect(links.first()).toHaveAttribute('href', /^\/artigo\/[a-z0-9-]+$/);
    // Sem rolagem horizontal no celular.
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('artigo reescrito mostra "Atualizado em" e mantém o SSR', async ({ page }) => {
    await page.goto('/artigo/professores-saude-mental');
    await expect(page.locator('article')).toHaveAttribute('data-ssr', '1');
    await expect(page.locator('.artigo-meta', { hasText: 'Atualizado em' })).toBeVisible();
    await expect(page.locator('.lead-para')).toContainText('Salas cheias');
  });
});

test.describe('Páginas institucionais no celular', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const url of ['/', '/privacidade', '/instagram']) {
    test(`${url} sem rolagem horizontal e com a marca nova`, async ({ page }) => {
      await page.goto(url);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await expect(page).toHaveTitle(/Saúde Mental · Doutor Antônio Felipe/);
      await expect(page.locator('.rodape')).toContainText('Portal de Saúde Mental Doutor Antônio Felipe Garabito');
    });
  }
});
