const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validarPlano,
  escolherMotor,
  estimarCustoPlano,
  montarRequisicao,
  estimarCapitulo,
  interpretarArgs,
} = require('../../scripts/video/fornecedor_fal');

const dialogo = (duracaoS, resolucao = '720p') => ({ duracaoS, resolucao, personagens: 1, movimento: false });

test('dialogo com 1 personagem sem movimento usa Wan 2.2 S2V', () => {
  assert.equal(escolherMotor(dialogo(5)), 'dialogo');
});

test('mais de um personagem ou movimento vai para o motor de movimento (pendente)', () => {
  assert.equal(escolherMotor({ duracaoS: 5, personagens: 2 }), 'movimento');
  assert.equal(escolherMotor({ duracaoS: 5, personagens: 1, movimento: true }), 'movimento');
});

test('rejeita plano acima de 7 s, zero e resolucao fora da lista', () => {
  assert.throws(() => validarPlano(dialogo(8)), /entre 0 e 7/);
  assert.throws(() => validarPlano(dialogo(0)), /entre 0 e 7/);
  assert.throws(() => validarPlano(dialogo(5, '1080p')), /720p ou 480p/);
});

test('custo: 5 s em 720p = US$ 1,00; em 480p = US$ 0,50', () => {
  assert.equal(estimarCustoPlano(dialogo(5, '720p')).custoUsd, 1.0);
  assert.equal(estimarCustoPlano(dialogo(5, '480p')).custoUsd, 0.5);
});

test('motor de movimento não tem custo nem endpoint confirmados', () => {
  const c = estimarCustoPlano({ duracaoS: 5, personagens: 2 });
  assert.equal(c.custoUsd, null);
  assert.match(c.pendente, /confirmar/);
  assert.throws(() => montarRequisicao({ duracaoS: 5, personagens: 2 }, { imagemUrl: 'a', audioUrl: 'b' }), /confirmar/);
});

test('requisição do dialogo tem endpoint oficial e só os campos esperados, sem chave', () => {
  const r = montarRequisicao(dialogo(6), { imagemUrl: 'https://x/ref.png', audioUrl: 'https://x/fala.mp3' });
  assert.ok(typeof r.body.prompt === 'string' && r.body.prompt.length > 0, 'schema exige prompt');
  assert.equal(r.endpoint, 'fal-ai/wan/v2.2-14b/speech-to-video');
  assert.deepEqual(Object.keys(r.body).sort(), ['audio_url', 'image_url', 'prompt', 'resolution']);
  assert.equal(r.body.resolution, '720p');
  assert.equal(JSON.stringify(r).toLowerCase().includes('key'), false);
});

test('requisição exige imagem e áudio', () => {
  assert.throws(() => montarRequisicao(dialogo(5), { imagemUrl: 'a' }), /obrigatórios/);
});

test('capítulo de 45 s em 720p custa US$ 9,00 e marca teto estourado', () => {
  const planos = [dialogo(5), dialogo(5), dialogo(5), dialogo(5), dialogo(5), dialogo(5), dialogo(5), dialogo(5), dialogo(5)];
  const r = estimarCapitulo(planos, { tetoUsd: 8 });
  assert.equal(r.segundos, 45);
  assert.equal(r.custoUsd, 9.0);
  assert.equal(r.acimaDoTeto, true);
});

test('capítulo com plano de movimento conta como pendente, não como custo', () => {
  const r = estimarCapitulo([dialogo(5), { duracaoS: 5, personagens: 3 }]);
  assert.equal(r.custoUsd, 1.0);
  assert.equal(r.planosPendentes, 1);
});

test('CLI recusa --aplicar e aceita dry-run', () => {
  assert.throws(() => interpretarArgs(['cap.json', '--aplicar']), /não implementado/);
  assert.deepEqual(interpretarArgs(['cap.json']), { modo: 'dry-run', arquivo: 'cap.json' });
});
