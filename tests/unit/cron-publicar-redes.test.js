// Cron de publicação das redes (ordem do Dr. Antônio, 16/12/2026): 20:15 de Salvador = 23:15 UTC, todos os dias.
// A Vercel pode disparar dentro da hora (variação do plano); a janela da estreia aceita essa variação.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..', '..');

test('publicar-redes-v2 roda às 23:15 UTC (20:15 de Salvador), uma vez no vercel.json', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(RAIZ, 'vercel.json'), 'utf8'));
  const crons = (vercel.crons || []).filter((c) => c.path === '/api/cron/publicar-redes-v2');
  assert.equal(crons.length, 1, 'o cron deve aparecer uma única vez');
  assert.equal(crons[0].schedule, '15 23 * * *');
});

test('os demais crons de publicação não foram alterados', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(RAIZ, 'vercel.json'), 'utf8'));
  const agendados = (vercel.crons || []).find((c) => c.path === '/api/cron/publicar-agendados');
  assert.ok(agendados, 'publicar-agendados continua no vercel.json');
  assert.equal(agendados.schedule, '0 11 * * *');
});
