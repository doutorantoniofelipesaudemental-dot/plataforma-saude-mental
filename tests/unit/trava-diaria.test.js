// Trava diária (scripts/travaDiaria.js): só grava o dia quando o comando deu certo E fez algo.
const test = require('node:test');
const assert = require('node:assert/strict');
const { deveGravarTrava } = require('../../scripts/travaDiaria');

test('publicou algo com código 0 → grava a trava', () => {
  assert.equal(deveGravarTrava(0, 'PUBLICADO short-serie-cap1 → https://youtu.be/x'), true);
});

test('nada devido agora com código 0 → NÃO grava (o horário seguinte ainda pode publicar)', () => {
  assert.equal(deveGravarTrava(0, 'nada devido agora.\n'), false);
});

test('erro (código diferente de 0) → NÃO grava, para o Agendador poder tentar de novo no dia', () => {
  assert.equal(deveGravarTrava(1, 'ERRO em x'), false);
  assert.equal(deveGravarTrava(null, ''), false);
});

test('tarefa genérica com código 0 e sem a frase → grava (comportamento antigo preservado)', () => {
  assert.equal(deveGravarTrava(0, 'narração gerada: 3 arquivos'), true);
  assert.equal(deveGravarTrava(0, undefined), true);
});
