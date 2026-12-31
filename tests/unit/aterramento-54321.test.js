// Aterramento 5-4-3-2-1 (ordem 35C): página estática + script local, sem envio nem armazenamento.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '..', '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n');
const html = ler('public/aterramento-5-4-3-2-1.html');
const js = ler('public/aterramento-5-4-3-2-1.js');
const vercel = JSON.parse(ler('vercel.json'));

test('cinco passos na ordem 5-4-3-2-1 e linha de crise do padrão', () => {
  const nomes = ['5 coisas', '4 coisas', '3 sons', '2 cheiros', '1 gosto'];
  let ultimo = -1;
  for (const n of nomes) {
    const i = html.indexOf(n);
    assert.ok(i > ultimo, n);
    ultimo = i;
  }
  assert.equal((html.match(/data-passo="/g) || []).length, 5);
  assert.ok(html.includes('Em crise: CVV 188 · SAMU 192 · Pronto Atendimento Psiquiatrico (onde houver)'));
});

test('identificação uma vez e sem oferta de consulta ou mensageria', () => {
  for (const t of ['CRM-BA 41322', 'RQE 26638', 'NÃO ESPECIALISTA']) assert.equal(html.split(t).length - 1, 1, t);
  assert.doesNotMatch(html, /agend|wa\.me|whatsapp|consulta particular/i);
});

test('script sem envio, armazenamento ou cookies', () => {
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|indexedDB/);
});

test('animação respeita prefers-reduced-motion', () => {
  assert.match(html, /@media \(prefers-reduced-motion:reduce\)[^}]*animation:none/);
});

test('rota registrada no vercel.json', () => {
  const r = vercel.routes.find((x) => x.src === '/aterramento-5-4-3-2-1/?');
  assert.ok(r, 'rota ausente');
  assert.equal(r.dest, '/public/aterramento-5-4-3-2-1.html');
});
