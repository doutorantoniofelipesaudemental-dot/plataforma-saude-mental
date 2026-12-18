const test = require('node:test');
const assert = require('node:assert/strict');
const { planejarCorrecao, pendenciasSingular } = require('../../backend/lib/correcoesArtigos');

const TIT_IDOSO = 'Saúde mental do idoso: o que toda família precisa saber';
const TIT_CONSULTA = 'Saúde mental do idoso: rastreio na consulta de rotina';

test('troca o título do artigo de família mantendo o slug', () => {
  const r = planejarCorrecao({ slug: 'saude-mental-idoso', titulo: TIT_IDOSO, conteudo: 'Sem menção.' });
  assert.equal(r.set.titulo, 'Saúde mental da pessoa idosa: o que toda família precisa saber');
  assert.equal(r.set.slug, undefined);
});

test('troca o título do artigo de consulta', () => {
  const r = planejarCorrecao({ slug: 'saude-mental-idoso-consulta', titulo: TIT_CONSULTA, conteudo: '' });
  assert.equal(r.set.titulo, 'Saúde mental da pessoa idosa: rastreio na consulta de rotina');
});

test('não altera quando o título atual não é o esperado', () => {
  const r = planejarCorrecao({ slug: 'saude-mental-idoso', titulo: 'Outro título', conteudo: '' });
  assert.equal(r.set.titulo, undefined);
  assert.ok(r.pendencias.some((p) => p.includes('título atual diferente')));
});

test('corrige o tema da indústria para Cuidadores e Trabalho', () => {
  const r = planejarCorrecao({ slug: 'saude-mental-industria-chao-fabrica', titulo: 'Saúde mental na indústria: particularidades do chão de fábrica', tema: 'habitos-sono', conteudo: 'texto' });
  assert.equal(r.set.tema, 'cuidar-de-quem-cuida');
  assert.equal(r.narracaoDesatualizada, false);
});

test('tema diferente do esperado não é sobrescrito', () => {
  const r = planejarCorrecao({ slug: 'saude-mental-industria-chao-fabrica', titulo: 'x', tema: 'outro', conteudo: 'texto' });
  assert.equal(r.set.tema, undefined);
  assert.ok(r.pendencias.some((p) => p.includes('tema atual diferente')));
});

test('concordância no corpo: frase exata vira pessoa idosa, plural fica', () => {
  const corpo = 'A literatura sobre saúde mental do idoso cresce. Idosos e pessoas idosas são avaliados. Cuidado do idosos? Não. Trata-se de idosos em risco.';
  const r = planejarCorrecao({ slug: 'saude-mental-idoso', titulo: TIT_IDOSO, conteudo: corpo });
  assert.match(r.set.conteudo, /saúde mental da pessoa idosa/);
  assert.match(r.set.conteudo, /Idosos e pessoas idosas/);
  assert.match(r.set.conteudo, /em risco/);
  assert.equal(r.narracaoDesatualizada, true);
});

test('"do idosos" (plural) não é trocado pela regra do singular', () => {
  const r = planejarCorrecao({ slug: 'saude-mental-idoso', titulo: TIT_IDOSO, conteudo: 'o apoio dos idosos e do idosos' });
  assert.equal(r.set.conteudo, undefined);
  assert.equal(r.narracaoDesatualizada, false);
});

test('singular fora das frases exatas vai para pendências, não é trocado', () => {
  const corpo = 'Quando o idoso chega ao PA, a equipe avalia o idoso com queixa.';
  const r = planejarCorrecao({ slug: 'saude-mental-idoso', titulo: TIT_IDOSO, conteudo: corpo });
  assert.equal(r.set.conteudo, undefined);
  assert.ok(r.pendencias.some((p) => p.includes('revisar concordância') && p.includes('o idoso chega')));
});

test('sem mudança no corpo não marca narração desatualizada', () => {
  const r = planejarCorrecao({ slug: 'saude-mental-idoso', titulo: TIT_IDOSO, conteudo: 'Texto sem termos.' });
  assert.equal(r.set.conteudo, undefined);
  assert.equal(r.narracaoDesatualizada, false);
});

test('pendenciasSingular devolve contexto curto', () => {
  const out = pendenciasSingular('um teste com o idoso aqui');
  assert.equal(out.length, 1);
  assert.match(out[0], /o idoso/);
});
