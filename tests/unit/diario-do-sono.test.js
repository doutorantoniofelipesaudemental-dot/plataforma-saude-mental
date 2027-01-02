// Diário do sono de 7 dias (ordem 35C): registro local, sem envio nem armazenamento.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '..', '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n');
const html = ler('public/diario-do-sono-7-dias.html');
const js = ler('public/diario-do-sono-7-dias.js');
const vercel = JSON.parse(ler('vercel.json'));

test('sete dias com hora de deitar, acordar e avaliação', () => {
  for (let d = 1; d <= 7; d++) {
    assert.ok(html.includes(`id="deitar${d}"`), `deitar${d}`);
    assert.ok(html.includes(`id="acordar${d}"`), `acordar${d}`);
    assert.ok(html.includes(`id="sono${d}"`), `sono${d}`);
  }
});

test('dicas com a fonte da USP e a recomendação de 15 dias', () => {
  assert.ok(html.includes('Faculdade de Medicina da USP'));
  assert.ok(html.includes('pelo menos 15 dias'));
  assert.ok(html.includes('Ter hora certa para deitar e para acordar'));
});

test('cálculo de duração atravessa a meia-noite', () => {
  assert.match(js, /\(minutos\(ac\) - minutos\(de\) \+ 1440\) % 1440/);
});

test('sem envio, armazenamento, mensageria ou oferta de consulta', () => {
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|indexedDB/);
  assert.doesNotMatch(html, /agend|wa\.me|whatsapp|consulta particular/i);
});

test('aviso de não diagnóstico, linha de crise e identificação uma vez', () => {
  assert.ok(html.includes('Não é diagnóstico.'));
  assert.ok(html.includes('Em crise: CVV 188 · SAMU 192 · Pronto Atendimento Psiquiátrico (onde houver)'));
  for (const t of ['CRM-BA 41322', 'RQE 26638', 'NÃO ESPECIALISTA']) assert.equal(html.split(t).length - 1, 1, t);
});

test('rota registrada no vercel.json', () => {
  const r = vercel.routes.find((x) => x.src === '/diario-do-sono-7-dias/?');
  assert.ok(r, 'rota ausente');
  assert.equal(r.dest, '/public/diario-do-sono-7-dias.html');
});
