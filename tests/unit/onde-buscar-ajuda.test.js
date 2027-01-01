// Mini-app "Onde buscar ajuda" (ordem 35C): página estática + script local, sem envio nem armazenamento.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '..', '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n');
const html = ler('public/onde-buscar-ajuda.html');
const js = ler('public/onde-buscar-ajuda.js');
const vercel = JSON.parse(ler('vercel.json'));

test('linha de crise exatamente como no padrão do canal', () => {
  assert.ok(html.includes('Em crise: CVV 188 · SAMU 192 · Pronto Atendimento Psiquiátrico (onde houver)'));
});

test('aviso de não diagnóstico e identificação uma vez por página', () => {
  assert.ok(html.includes('Não é diagnóstico e não substitui consulta.'));
  for (const t of ['CRM-BA 41322', 'RQE 26638', 'NÃO ESPECIALISTA']) assert.equal(html.split(t).length - 1, 1, t);
});

test('sem oferta de consulta, agendamento ou mensageria de terceiros', () => {
  assert.doesNotMatch(html, /agend|wa\.me|whatsapp|consulta particular/i);
});

test('script sem envio de dados, armazenamento ou cookies', () => {
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|indexedDB/);
});

test('fluxo: físico > crise > repetição > geral, com SAMU e descarte de infarto', () => {
  assert.ok(js.indexOf("'fisico'") < js.indexOf("'crise'"));
  assert.match(js, /descarte o infarto primeiro/);
  assert.match(js, /UBS/);
  assert.match(js, /CAPS/);
});

test('rota registrada no vercel.json', () => {
  const r = vercel.routes.find((x) => x.src === '/onde-buscar-ajuda/?');
  assert.ok(r, 'rota ausente');
  assert.equal(r.dest, '/public/onde-buscar-ajuda.html');
});
