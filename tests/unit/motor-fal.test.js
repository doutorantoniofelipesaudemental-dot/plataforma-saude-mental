const test = require('node:test');
const assert = require('node:assert/strict');
const { escolherMotor, custoPlano, estimarCapitulo, MOTORES } = require('../../backend/lib/video/motorFal.js');

test('dialogo com um personagem usa Wan 2.2 S2V', () => {
  assert.equal(escolherMotor({ tipo: 'dialogo', personagens: 1 }).motor, 'wan_s2v');
});

test('movimento ou mais de um personagem usa Kling 3.0', () => {
  assert.equal(escolherMotor({ tipo: 'movimento', personagens: 1 }).motor, 'kling_v3');
  assert.equal(escolherMotor({ tipo: 'dialogo', personagens: 2 }).motor, 'kling_v3');
});

test('tipo fora das regras nao escolhe motor', () => {
  assert.equal(escolherMotor({ tipo: 'cenario', personagens: 0 }).motor, null);
});

test('custo Wan 720p e 480p por segundo', () => {
  assert.equal(custoPlano({ tipo: 'dialogo', personagens: 1, segundos: 5 }).custoUSD, 1);
  assert.equal(custoPlano({ tipo: 'dialogo', personagens: 1, segundos: 5 }, { qualidade: '480p' }).custoUSD, 0.5);
});

test('custo Kling sem audio usa 0,112 por segundo', () => {
  assert.equal(custoPlano({ tipo: 'movimento', personagens: 1, segundos: 5 }).custoUSD, 0.56);
});

test('estimativa de capitulo soma por motor e separa pendentes', () => {
  const r = estimarCapitulo([
    { id: 'a', tipo: 'dialogo', personagens: 1, segundos: 6 },
    { id: 'b', tipo: 'movimento', personagens: 1, segundos: 4 },
    { id: 'c', tipo: 'cenario', personagens: 0, segundos: 3 },
  ]);
  assert.equal(r.segundosTotal, 13);
  assert.equal(r.porMotor.wan_s2v, 1.2);
  assert.equal(r.porMotor.kling_v3, 0.448);
  assert.deepEqual(r.pendentes, ['c']);
});

test('endpoints configurados', () => {
  assert.equal(MOTORES.wan_s2v.endpoint, 'fal-ai/wan/v2.2-14b/speech-to-video');
  assert.equal(MOTORES.kling_v3.endpoint, 'fal-ai/kling-video/v3/pro/image-to-video');
});
