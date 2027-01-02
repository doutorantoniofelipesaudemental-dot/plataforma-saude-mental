// Ordem do Dr. 25/12/2026 17:30: endereço do Portal no cartão final das peças NOVAS e SAMU pronunciado por extenso no TTS.
const { test } = require('node:test');
const assert = require('node:assert');
const { validarRoteiro, errosCartao, pronunciaTts, ENDERECO_PORTAL, CREDITO_LINHA, CVV_LINHA, IA_LINHA } =
  require('../../producao-audiovisual/montador/montar');
const { IDENTIFICACAO_COMPLETA } = require('../../backend/lib/identificacaoCfm');

const CARTAO_BASE = [...IDENTIFICACAO_COMPLETA.split('\n'), CREDITO_LINHA, CVV_LINHA, IA_LINHA];
const CARTAO_COM_ENDERECO = [...CARTAO_BASE, `Portal: ${ENDERECO_PORTAL}`];
const CENA_CARTAO = (cartao) => ({ cena_id: 'fim', tipo: 'cartela', duracao_s: 8, fala: '', texto_tela: 'Portal', fonte_pmid: null, cartao });
const ROTEIRO = (extra, cartao) => ({
  slug: 'serie-teste', fonteArtigo: 'x', formato: 'animacao-9x16', titulo: 'Teste', identificacao: true,
  avisos: { ia: true, cvvSamu: true, orientacaoGeral: true }, cenas: [CENA_CARTAO(cartao)], ...extra,
});

test('peça antiga (sem flag) continua aceita sem endereço no cartão', () => {
  assert.strictEqual(validarRoteiro(ROTEIRO({}, CARTAO_BASE)).ok, true);
});

test('peça nova com exigeEnderecoPortal reprova cartão sem o endereço', () => {
  const r = validarRoteiro(ROTEIRO({ exigeEnderecoPortal: true }, CARTAO_BASE));
  assert.strictEqual(r.ok, false);
  assert.ok(r.erros.some((e) => e.includes('endereço do Portal')));
});

test('peça nova com endereço no cartão passa', () => {
  assert.strictEqual(validarRoteiro(ROTEIRO({ exigeEnderecoPortal: true }, CARTAO_COM_ENDERECO)).ok, true);
});

test('errosCartao sem flag não exige endereço (compatibilidade)', () => {
  assert.deepStrictEqual(errosCartao(CARTAO_BASE), []);
  assert.strictEqual(errosCartao(CARTAO_BASE, true).length, 1);
});

test('SAMU 192 vira SAMU cento e noventa e dois só na fala', () => {
  assert.strictEqual(pronunciaTts('Em crise: CVV 188 · SAMU 192'), 'Em crise: CVV 188 · SAMU cento e noventa e dois');
});

test('pronúncia não mexe em texto sem SAMU 192 nem em SAMU_192 ou SAMU 1920', () => {
  assert.strictEqual(pronunciaTts('Procure a UBS.'), 'Procure a UBS.');
  assert.strictEqual(pronunciaTts('SAMU 1920'), 'SAMU 1920');
});
