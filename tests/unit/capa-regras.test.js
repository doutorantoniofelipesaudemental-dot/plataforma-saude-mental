const { test } = require('node:test');
const assert = require('node:assert/strict');
const { eSensivel, fundoPermitido, ajustarTitulo, FUNDOS_BANIDOS, FUNDOS_NEUTROS } = require('../../backend/lib/capaRegras');

test('fundos banidos nunca são permitidos, nem nos temas comuns', () => {
  for (const f of FUNDOS_BANIDOS) {
    assert.equal(fundoPermitido(f, false), false, f);
    assert.equal(fundoPermitido(f, true), false, f);
  }
});

test('tema sensível usa só fundo neutro', () => {
  assert.equal(fundoPermitido('01-06-169', true), false, 'arco-íris não é neutro');
  assert.equal(fundoPermitido(FUNDOS_NEUTROS[0], true), true);
});

test('detecta temas sensíveis, inclusive com acento', () => {
  assert.equal(eSensivel('Suicídio entre jovens indígenas no Brasil'), true);
  assert.equal(eSensivel('Pensamentos suicidas na adolescência'), true);
  assert.equal(eSensivel('Violência doméstica deixa marcas'), true);
  assert.equal(eSensivel('Cuidar de pai ou mãe com demência: o luto antecipado'), true);
  assert.equal(eSensivel('TDAH na infância: sinais e tratamento'), false);
});

test('título que não cabe em 4 linhas reduz a fonte e nunca recebe reticências', () => {
  // simula quebra: 56 px gera 5 linhas, 52 px gera 4
  const quebrar = (tam) => (tam >= 56 ? ['a', 'b', 'c', 'd', 'e'] : ['a', 'b', 'c', 'd']);
  const r = ajustarTitulo(quebrar, 4);
  assert.equal(r.tamanho, 52);
  assert.equal(r.linhas.some((l) => l.endsWith('…')), false);
});

test('título que não cabe nem em 40 px não gera capa (sem corte)', () => {
  assert.equal(ajustarTitulo(() => ['a', 'b', 'c', 'd', 'e'], 4), null);
});
