const { test } = require('node:test');
const assert = require('node:assert/strict');
const { faltandoCapaV2, listarPublicados } = require('../../scripts/capas/checarCapasV2.js');

test('faltandoCapaV2 devolve só os publicados sem capa v2', () => {
  const pub = ['a', 'b', 'c', 'b'];
  assert.deepEqual(faltandoCapaV2(pub, ['a']), ['b', 'c']);
});

test('faltandoCapaV2 vazio quando todos têm capa v2', () => {
  assert.deepEqual(faltandoCapaV2(['a'], ['a', 'x']), []);
});

test('listarPublicados percorre todas as páginas da API', async () => {
  const paginas = {
    1: { itens: [{ slug: 'a' }], paginacao: { paginas: 2 } },
    2: { itens: [{ slug: 'b' }], paginacao: { paginas: 2 } },
  };
  const fake = async (url) => {
    const p = Number(new URL(url).searchParams.get('pagina'));
    return { ok: true, json: async () => paginas[p] };
  };
  assert.deepEqual(await listarPublicados(fake, 'http://x'), ['a', 'b']);
});

test('listarPublicados lança erro quando a API falha', async () => {
  const fake = async () => ({ ok: false, status: 500, json: async () => ({}) });
  await assert.rejects(listarPublicados(fake, 'http://x'), /500/);
});
