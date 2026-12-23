// Landing estática "Onde me acompanhar" (public/) e capas das páginas de eixo.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { gerar } = require('../../scripts/gerarLandingAcompanhar');
const { CAPAS } = require('../../scripts/plano-diretor/capasEixos');

const RAIZ = path.resolve(__dirname, '..', '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n');
const html = ler('public/onde-me-acompanhar.html');
const marca = JSON.parse(ler('config/marca.json'));

test('a página no disco é a gerada a partir da fonte atual', () => {
  assert.equal(html, gerar(ler('public/linkedin.html'), marca));
});

test('identificação uma vez, CVV/SAMU, sem script de terceiros, mensageria ou oferta de consulta', () => {
  for (const t of ['CRM-BA 41322', 'RQE 26638', 'NÃO ESPECIALISTA']) assert.equal(html.split(t).length - 1, 1, t);
  assert.match(html, /CVV 188/);
  assert.match(html, /SAMU 192/);
  // Único script permitido: o snippet do Vercel Web Analytics (ordem do Dr. 23/12/2026 00:10).
  const SNIPPET_VA = '<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};</script>\n<script defer src="/_vercel/insights/script.js"></script>';
  assert.equal(html.split(SNIPPET_VA).length - 1, 1);
  const semAnalytics = html.split(SNIPPET_VA).join('');
  assert.equal(/<script\b|<iframe\b|wa\.me|whatsapp|agende|agendar|consultório/i.test(semAnalytics), false);
});

test('canais: endereço vazio não aparece', () => {
  const semExtras = gerar(ler('public/linkedin.html'), { ...marca, SPOTIFY_SHOW_URL: '', FACEBOOK_URL: '', LINKEDIN_PERFIL_PERSONALIZADO: false });
  const principal = semExtras.slice(semExtras.indexOf('<main'), semExtras.indexOf('</main>'));
  assert.equal(/Spotify|Facebook|linkedin\.com\/in/i.test(principal), false);
  assert.match(principal, /instagram\.com\/doutor\.antoniofelipe\.smental/);
});

test('rota, sitemap e canonical', () => {
  assert.ok(ler('vercel.json').includes('"/public/onde-me-acompanhar.html"'));
  assert.ok(ler('backend/lib/sitemap.js').includes("'/onde-me-acompanhar'"));
  assert.ok(html.includes('<link rel="canonical" href="https://www.drantoniofelipemedico.com.br/onde-me-acompanhar">'));
});

test('sete capas: arquivo até 200 KB, texto alternativo na landing e na página do eixo', () => {
  CAPAS.forEach((alt, i) => {
    const n = i + 1;
    assert.ok(fs.statSync(path.join(RAIZ, 'public', 'assets', 'img', 'eixos', `eixo-${n}.webp`)).size < 200 * 1024);
    assert.ok(html.includes(`/assets/img/eixos/eixo-${n}.webp`));
    assert.ok(ler(`public/pilares/eixo-${n}.html`).includes(`alt="${alt}"`), `eixo-${n}`);
  });
});
