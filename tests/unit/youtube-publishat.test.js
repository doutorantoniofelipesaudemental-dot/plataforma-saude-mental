// publishAt no futuro no envio (ordem 18/12/2026 23:40): slot vencido não pode gerar vídeo privado para sempre.
const test = require('node:test');
const assert = require('node:assert/strict');
const yt = require('../../backend/lib/youtube');

const AGORA = Date.parse('2026-12-18T23:30:00.000Z');
const MIN5 = 5 * 60e3;

test('slot futuro: mantém o horário do slot', () => {
  assert.equal(yt.publicarEmEfetivo('2026-12-19T23:15:00.000Z', AGORA), '2026-12-19T23:15:00.000Z');
});

test('slot vencido: agenda para agora + 5 min (cap. 1 teria ficado privado com o slot de 20:15 BRT)', () => {
  assert.equal(yt.publicarEmEfetivo('2026-12-18T23:15:00.000Z', AGORA), new Date(AGORA + MIN5).toISOString());
});

test('slot a menos de 5 min: usa a margem, não o horário vencido', () => {
  assert.equal(yt.publicarEmEfetivo('2026-12-18T23:32:00.000Z', AGORA), new Date(AGORA + MIN5).toISOString());
});

test('sem publicarEm: devolve null (item público como antes)', () => {
  assert.equal(yt.publicarEmEfetivo(null, AGORA), null);
  assert.equal(yt.publicarEmEfetivo(undefined, AGORA), null);
});

test('publicarEm inválido: erro explícito', () => {
  assert.throws(() => yt.publicarEmEfetivo('amanhã cedo', AGORA), (e) => e.codigo === 'YOUTUBE_PUBLICARTEM_INVALIDO');
});

test('status enviado: privado com publishAt no futuro', () => {
  const efetivo = yt.publicarEmEfetivo('2026-12-18T23:15:00.000Z', AGORA);
  const st = yt.montarStatus({ privacidade: 'public', publicarEm: efetivo });
  assert.equal(st.privacyStatus, 'private');
  assert.ok(Date.parse(st.publishAt) > AGORA, 'publishAt deve ser futuro');
});
