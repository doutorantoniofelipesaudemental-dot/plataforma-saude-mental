// Player de narração fixo (ordem 35D, fatia 3): só melhora a página; o player original continua no topo e a barra fixa aparece ao rolar.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..', '..');
const ler = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');

test('artigo.js ativa o player fixo só quando há áudio e usa sentinela no lugar do bloco', () => {
  const js = ler('public/assets/js/artigo.js');
  assert.match(js, /function ativarPlayerFixo\(\)/);
  assert.match(js, /querySelector\('audio'\)/);
  assert.match(js, /bloco\.before\(sentinela\)/);
  assert.match(js, /ativarPlayerFixo\(\);\s*\n\s*conteudo\.setAttribute\('aria-busy', 'false'\)/);
});

test('extras.css define a barra fixa acima dos botões fixos e o ajuste de rodapé', () => {
  const css = ler('public/assets/css/extras.css');
  assert.match(css, /\.artigo-narracao--fixa \{[^}]*position: fixed/);
  assert.match(css, /bottom: 4\.5rem/);
  assert.match(css, /body\.tem-player-fixo/);
});
