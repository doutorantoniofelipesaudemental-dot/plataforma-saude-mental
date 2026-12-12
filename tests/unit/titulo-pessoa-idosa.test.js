const { test } = require('node:test');
const assert = require('node:assert/strict');
const { transformarTitulo, ALTERACOES } = require('../../backend/scripts/tituloPessoaIdosa');

test('troca o título de depressão no idoso e mantém o resto da frase', () => {
  const alt = ALTERACOES.find((a) => a.slug === 'depressao-no-idoso');
  assert.equal(transformarTitulo(alt.de, alt), alt.para);
  assert.match(alt.para, /^Depressão na pessoa idosa não é "coisa da idade"/);
});

test('troca o título da terceira idade por pessoa idosa', () => {
  const alt = ALTERACOES.find((a) => a.slug === 'envelhecimento-ativo-isolamento-social');
  assert.equal(transformarTitulo(alt.de, alt), 'Saúde mental da pessoa idosa: isolamento social e preservação emocional');
});

test('aborta se o título atual não for o esperado', () => {
  const alt = ALTERACOES[0];
  assert.throws(() => transformarTitulo('Outro título', alt), /diferente do esperado/);
});

test('slugs não mudam (só o título)', () => {
  assert.deepEqual(ALTERACOES.map((a) => a.slug), ['depressao-no-idoso', 'envelhecimento-ativo-isolamento-social']);
});
