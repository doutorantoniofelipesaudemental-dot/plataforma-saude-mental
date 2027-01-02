const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { escolherMotor, estimarPlano, planejarCapitulo, montarRequisicao } = require('../../scripts/fal/planejarMotor');

test('diálogo de 1 personagem usa Wan 2.2 S2V; movimento ou 2+ personagens usa Kling', () => {
  assert.equal(escolherMotor({ tipo: 'dialogo', personagens: 1 }), 'wan-2.2-14b-s2v');
  assert.equal(escolherMotor({ tipo: 'dialogo', personagens: 2 }), 'kling-3.0');
  assert.equal(escolherMotor({ tipo: 'dialogo', personagens: 1, movimento: true }), 'kling-3.0');
});

test('custo do Wan S2V: 720p a US$ 0,20/s e 480p a US$ 0,10/s', () => {
  const a = estimarPlano({ id: 'p1', tipo: 'dialogo', personagens: 1, segundos: 5, resolucao: '720p' });
  assert.equal(a.custoUSD, 1);
  const b = estimarPlano({ id: 'p2', tipo: 'dialogo', personagens: 1, segundos: 5, resolucao: '480p' });
  assert.equal(b.custoUSD, 0.5);
});

test('Kling sem preço confirmado não entra no total e gera alerta', () => {
  const r = planejarCapitulo([
    { id: 'a', tipo: 'dialogo', personagens: 1, segundos: 10, resolucao: '720p' },
    { id: 'b', tipo: 'dialogo', personagens: 3, segundos: 10, resolucao: '720p' },
  ]);
  assert.equal(r.segundos, 20);
  assert.equal(r.custoConfirmadoUSD, 2);
  assert.ok(r.alertas.some((t) => t.includes('sem preço confirmado')));
  assert.equal(r.modo, 'dry-run');
});

test('teto excedido gera alerta', () => {
  const r = planejarCapitulo([{ id: 'a', tipo: 'dialogo', personagens: 1, segundos: 50, resolucao: '720p' }], { tetoUSD: 3 });
  assert.equal(r.custoConfirmadoUSD, 10);
  assert.ok(r.alertas.some((t) => t.includes('acima do teto')));
});

test('requisição é montada sem envio e sem endpoint de Kling inventado', () => {
  const w = montarRequisicao({ tipo: 'dialogo', personagens: 1, segundos: 5 });
  assert.equal(w.endpoint, 'fal-ai/wan/v2.2-14b/speech-to-video');
  assert.equal(w.enviada, false);
  const k = montarRequisicao({ tipo: 'dialogo', personagens: 2, segundos: 5 });
  assert.equal(k.endpoint, null);
});

test('módulo de dry-run não lê chave nem faz rede', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../scripts/fal/planejarMotor.js'), 'utf8');
  assert.ok(!/FAL_KEY|process\.env|fetch\(|require\('node:https?'\)/.test(src));
});
