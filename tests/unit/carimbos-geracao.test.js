const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { verificarCarimbos, CADEIA, LINHA_BASE } = require('../../scripts/lib/carimbosGeracao');

function raizTemporaria(pecas) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'carimbos-'));
  const dir = path.join(raiz, 'producao-audiovisual', 'episodios');
  fs.mkdirSync(dir, { recursive: true });
  for (const [nome, meta] of Object.entries(pecas)) {
    fs.mkdirSync(path.join(dir, nome));
    if (meta !== null) fs.writeFileSync(path.join(dir, nome, 'meta.json'), JSON.stringify(meta));
  }
  return raiz;
}

const OK = { gerado_por: [...CADEIA], criadoEm: '2026-12-11' };

test('peça da linha de base não é cobrada', () => {
  const raiz = raizTemporaria({ [LINHA_BASE[0]]: null });
  assert.deepEqual(verificarCarimbos({ raiz }).falhas, []);
});

test('peça nova sem meta.json reprova', () => {
  const raiz = raizTemporaria({ 'peca-nova': null });
  const r = verificarCarimbos({ raiz });
  assert.equal(r.falhas.length, 1);
  assert.match(r.falhas[0], /sem meta\.json/);
});

test('peça nova sem um dos carimbos da cadeia reprova', () => {
  const raiz = raizTemporaria({ 'peca-nova': { ...OK, gerado_por: CADEIA.slice(1) } });
  const r = verificarCarimbos({ raiz });
  assert.match(r.falhas[0], /faltam carimbos consultor-cientifico/);
});

test('peça nova com a cadeia completa e data a partir de 10/12/2026 passa', () => {
  const raiz = raizTemporaria({ 'peca-nova': OK });
  assert.deepEqual(verificarCarimbos({ raiz }).falhas, []);
});

test('peça nova com data anterior a 10/12/2026 reprova', () => {
  const raiz = raizTemporaria({ 'peca-nova': { ...OK, criadoEm: '2026-12-09' } });
  assert.match(verificarCarimbos({ raiz }).falhas[0], /anterior a 2026-12-10/);
});

test('sem pasta de episódios (checkout limpo) não falha', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'carimbos-vazio-'));
  assert.deepEqual(verificarCarimbos({ raiz }).falhas, []);
});
