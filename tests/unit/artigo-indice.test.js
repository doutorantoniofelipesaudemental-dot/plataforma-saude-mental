// Índice "Neste artigo" (ordem 35D, fatia 2): gerado só com 3 ou mais h2, sem ids repetidos, com alvo de 44 px.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..', '..');
const ler = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');

test('artigo.js monta o índice a partir dos h2 e só com 3 ou mais seções', () => {
  const js = ler('public/assets/js/artigo.js');
  assert.match(js, /function montarIndiceArtigo\(corpo\)/);
  assert.match(js, /titulos\.length < 3\) return;/);
  assert.match(js, /montarIndiceArtigo\(conteudo\);/);
  assert.match(js, /class|className = 'artigo-indice'/);
  assert.match(js, /while \(usados\.has\(id\)\)/);
});

test('o índice tem estilo, alvo de toque de 44 px e foco visível', () => {
  const css = ler('public/assets/css/extras.css');
  assert.match(css, /\.artigo-indice li a \{[^}]*min-height: 44px/);
  assert.match(css, /\.artigo-indice a:focus-visible/);
  assert.match(css, /\.conteudo-artigo h2\[id\] \{ scroll-margin-top/);
});
