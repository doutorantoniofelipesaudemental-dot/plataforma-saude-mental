/**
 * Carrossel: "Layout: fonte grande" (ordem do Dr., 21/12/2026, carrossel do luto)
 * e rodapé de identificação quebrado por largura (sem texto saindo da arte).
 */
const { test } = require('node:test');
const assert = require('node:assert');
const { FONTE_SANS, MARGEM } = require('../../backend/lib/carrossel');
const { lerAprovado, tamanhoCorpo, linhasRodapeUltimo } = require('../../backend/lib/carrosselAprovado');
const { IDENTIFICACAO_3_LINHAS } = require('../../backend/lib/legendaInstagram');

const LARGURA_UTIL = 1080 - MARGEM * 2;
const TAMANHO_RODAPE = 26;

function largura(texto, tamanho) {
  const escala = tamanho / FONTE_SANS.unitsPerEm;
  let total = 0;
  for (const c of texto) total += (FONTE_SANS.charToGlyph(c).advanceWidth || 0) * escala;
  return total;
}

const MD = (extra) =>
  ['# APROVADO — Teste', '', '## Carrossel', '| 1 | O luto não tem prazo certo. | Capa |', '| 2 | Outro texto curto. | Fundo |', extra, ''].join('\n');

test('lê "Layout: fonte grande" do rascunho aprovado', () => {
  assert.strictEqual(lerAprovado(MD('Layout: fonte grande')).fonteGrande, true);
  assert.strictEqual(lerAprovado(MD('')).fonteGrande, false);
});

test('texto curto com fonte grande usa corpo maior; padrão inalterado', () => {
  assert.strictEqual(tamanhoCorpo('O luto não tem prazo certo.', true), 64);
  assert.strictEqual(tamanhoCorpo('O luto não tem prazo certo.', false), 50);
  assert.strictEqual(tamanhoCorpo('x'.repeat(200), true), 46);
  assert.strictEqual(tamanhoCorpo('x'.repeat(200), false), 40);
});

test('linhas da identificação cabem na largura útil (nada sai da arte)', () => {
  const linhas = linhasRodapeUltimo(IDENTIFICACAO_3_LINHAS);
  for (const linha of linhas) {
    assert.ok(largura(linha, TAMANHO_RODAPE) <= LARGURA_UTIL, `linha acima da largura: ${linha}`);
  }
  assert.ok(linhas.join(' ').replace(/\s+/g, ' ').includes('Atenção Primária à Saúde (APS)'));
});
