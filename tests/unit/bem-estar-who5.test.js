// WHO-5 (ordem 35C): itens oficiais em português, versão de 1998, sem envio nem armazenamento.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '..', '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n');
const html = ler('public/bem-estar-who5.html');
const js = ler('public/bem-estar-who5.js');
const vercel = JSON.parse(ler('vercel.json'));

test('cinco itens oficiais, verbatim, e período de duas semanas', () => {
  for (const t of [
    'Senti-me alegre e bem disposto/a',
    'Senti-me calmo/a e tranquilo/a',
    'Senti-me activo/a e enérgico/a',
    'Acordei a sentir-me fresco/a e repousado/a',
    'O meu dia-a-dia tem sido preenchido com coisas que me interessam',
  ]) assert.ok(html.includes(t), t);
  assert.ok(html.includes('últimas duas semanas'));
  for (let i = 1; i <= 5; i++) assert.equal(html.split(`name="item${i}"`).length - 1, 6, `item${i}`);
});

test('fonte e copyright da versão oficial presentes', () => {
  assert.ok(html.includes('Psychiatric Research Unit, Mental Health Centre North Zealand'));
  assert.ok(html.includes('versão de 1998'));
});

test('regra de alerta: pontuação abaixo de 13 ou item 0/1 (regra da fonte)', () => {
  assert.match(js, /soma < 13 \|\| alerta/);
  assert.match(js, /v <= 1/);
});

test('aviso de não diagnóstico e identificação uma vez', () => {
  assert.ok(html.includes('Não é diagnóstico.'));
  for (const t of ['CRM-BA 41322', 'RQE 26638', 'NÃO ESPECIALISTA']) assert.equal(html.split(t).length - 1, 1, t);
  assert.ok(html.includes('Em crise: CVV 188 · SAMU 192 · Pronto Atendimento Psiquiatrico (onde houver)'));
});

test('sem envio, armazenamento, mensageria ou oferta de consulta', () => {
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|indexedDB/);
  assert.doesNotMatch(html, /agend|wa\.me|whatsapp|consulta particular/i);
});

test('rota registrada no vercel.json', () => {
  const r = vercel.routes.find((x) => x.src === '/bem-estar-who5/?');
  assert.ok(r, 'rota ausente');
  assert.equal(r.dest, '/public/bem-estar-who5.html');
});
