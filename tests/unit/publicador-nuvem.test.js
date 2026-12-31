const test = require('node:test');
const assert = require('node:assert/strict');
const { planejarItem, planejarFila } = require('../../scripts/nuvem/planoPublicacao');

const OK = { conferidor: true, chat: true, dr: true };
const base = {
  id: 'longa-v6g', rede: 'youtube', status: 'aprovado',
  aprovacoes: OK, sha256Aprovado: 'abc123',
};
const freiosLigados = { YOUTUBE_PUBLICACAO_ATIVA: 'true', REDES_PUBLICACAO_ATIVA: 'true' };

test('item completo, hash igual e freio ligado fica pronto para subir', () => {
  const p = planejarItem(base, { ambiente: freiosLigados, hashAtual: 'abc123' });
  assert.equal(p.situacao, 'PRONTO-PARA-SUBIR');
  assert.deepEqual(p.motivos, []);
});

test('falta de qualquer das 3 aprovações bloqueia', () => {
  for (const etapa of ['conferidor', 'chat', 'dr']) {
    const it = { ...base, aprovacoes: { ...OK, [etapa]: false } };
    const p = planejarItem(it, { ambiente: freiosLigados, hashAtual: 'abc123' });
    assert.equal(p.situacao, 'BLOQUEADO');
    assert.ok(p.motivos.includes(`falta aprovação: ${etapa}`));
  }
});

test('status diferente de "aprovado" nunca sobe', () => {
  const p = planejarItem({ ...base, status: 'rascunho' }, { ambiente: freiosLigados, hashAtual: 'abc123' });
  assert.equal(p.situacao, 'BLOQUEADO');
});

test('hash diferente, ausente ou arquivo local faltando bloqueia', () => {
  assert.ok(planejarItem(base, { ambiente: freiosLigados, hashAtual: 'outro' }).motivos.includes('hash diferente do aprovado'));
  assert.ok(planejarItem(base, { ambiente: freiosLigados, hashAtual: null }).motivos.includes('arquivo local ausente para conferir o hash'));
  assert.ok(planejarItem({ ...base, sha256Aprovado: undefined }, { ambiente: freiosLigados, hashAtual: 'abc123' }).motivos.includes('sha256 aprovado ausente'));
});

test('freio desligado ou ausente bloqueia só a rede correspondente', () => {
  const desligado = planejarItem(base, { ambiente: { YOUTUBE_PUBLICACAO_ATIVA: 'false' }, hashAtual: 'abc123' });
  assert.equal(desligado.situacao, 'BLOQUEADO');
  assert.ok(desligado.motivos.includes('freio YOUTUBE_PUBLICACAO_ATIVA desligado'));
  const semIg = planejarItem({ ...base, rede: 'instagram' }, { ambiente: { YOUTUBE_PUBLICACAO_ATIVA: 'true' }, hashAtual: 'abc123' });
  assert.ok(semIg.motivos.includes('freio REDES_PUBLICACAO_ATIVA desligado'));
});

test('rede desconhecida bloqueia', () => {
  const p = planejarItem({ ...base, rede: 'tiktok' }, { ambiente: freiosLigados, hashAtual: 'abc123' });
  assert.equal(p.situacao, 'BLOQUEADO');
  assert.ok(p.motivos.some((m) => m.startsWith('rede desconhecida')));
});

test('fila vazia ou ausente não quebra e não tem nada pronto', () => {
  assert.deepEqual(planejarFila({ itens: [] }), { total: 0, prontos: 0, planos: [] });
  assert.deepEqual(planejarFila({}), { total: 0, prontos: 0, planos: [] });
});

test('contagem de prontos na fila', () => {
  const fila = { itens: [base, { ...base, id: 'b', status: 'rascunho' }] };
  const r = planejarFila(fila, { ambiente: freiosLigados, hashes: { 'longa-v6g': 'abc123', b: 'x' } });
  assert.equal(r.total, 2);
  assert.equal(r.prontos, 1);
});
