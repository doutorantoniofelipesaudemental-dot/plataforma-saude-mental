// Resumo semanal de consumo (scripts/resumoConsumo.js, ordem 43F).
const { test } = require('node:test');
const assert = require('node:assert');
const r = require('../../scripts/resumoConsumo');

const CSV = [
  'data_hora,rotulo,codigo,duracao_s,tokens_entrada,tokens_saida,custo_usd',
  '2027-01-01 10:00:00,legenda,0,30,1000,200,0.10',
  '2027-01-01 11:00:00,legenda,0,20,500,100,0.05',
  '2027-01-02 09:00:00,roteiro,0,90,4000,900,0.60',
  '2027-01-02 12:00:00,titulo,1,5,200,20,json-indisponivel',
  'linha quebrada',
].join('\n');

test('lê linhas válidas e ignora cabeçalho e linhas quebradas', () => {
  const regs = r.lerLinhas(CSV);
  assert.strictEqual(regs.length, 4);
  const titulo = regs.find((x) => x.rotulo === 'titulo');
  assert.strictEqual(titulo.semCusto, true);
  assert.strictEqual(titulo.custo, 0);
});

test('resumo: totais, média por tarefa e top 3 por custo', () => {
  const res = r.resumir(r.lerLinhas(CSV));
  assert.strictEqual(res.rodadas, 4);
  assert.ok(Math.abs(res.custo - 0.75) < 1e-9);
  assert.strictEqual(res.tokensEntrada, 5700);
  assert.strictEqual(res.top3[0].rotulo, 'roteiro');
  const legenda = res.tarefas.find((t) => t.rotulo === 'legenda');
  assert.strictEqual(legenda.rodadas, 2);
  assert.ok(Math.abs(legenda.mediaCusto - 0.075) < 1e-9);
});

test('sugestão aponta tarefa que concentra mais de 40% do custo', () => {
  const res = r.resumir(r.lerLinhas(CSV));
  assert.match(r.sugerir(res), /"roteiro" concentra 80%/);
});

test('sem rodadas devolve mensagem e não divide por zero', () => {
  const res = r.resumir([]);
  assert.strictEqual(r.sugerir(res), 'Sem rodadas no período.');
  assert.ok(r.montarSecao(res, '2027-01-02', 7).includes('Rodadas: 0'));
});
