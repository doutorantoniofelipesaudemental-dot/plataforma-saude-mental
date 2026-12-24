// Narracao via ElevenLabs (ordem 23/12 23:05, item 2). NAO chama a API ate o Dr. liberar.
// Chave: so da variavel de ambiente ELEVENLABS_API_KEY (nunca impressa, nunca gravada em log).
// Padrao = dry-run: so conta caracteres e mostra o plano. Gasta so com --aplicar.
// Uso: node scripts/voz/elevenlabs-tts.js --texto arquivo.txt --saida arquivo.mp3 --voz VOICE_ID [--teto 2000] [--aplicar]
const fs = require('node:fs');
const path = require('node:path');

const args = process.argv.slice(2);
const opt = (nome, padrao) => { const i = args.indexOf(nome); return i >= 0 && args[i + 1] ? args[i + 1] : padrao; };
const aplicar = args.includes('--aplicar');
const textoArq = opt('--texto', null);
const saida = opt('--saida', null);
const voz = opt('--voz', null);
const teto = Number(opt('--teto', '2000'));
const modelo = opt('--modelo', 'eleven_multilingual_v2');

if (!textoArq || !saida || !voz) {
  console.error('Faltam --texto, --saida ou --voz. Ver o cabecalho do script.');
  process.exit(2);
}

const texto = fs.readFileSync(path.resolve(textoArq), 'utf8').trim();
const caracteres = [...texto].length;
console.log(`Caracteres: ${caracteres} (teto por chamada: ${teto}); modelo: ${modelo}; saida: ${saida}`);
if (caracteres > teto) {
  console.error('Parado: texto acima do teto por chamada. Divida o texto ou aumente --teto com ordem do Dr.');
  process.exit(3);
}
if (!aplicar) {
  console.log('DRY-RUN: nenhuma chamada feita. Use --aplicar depois da liberacao do Dr.');
  process.exit(0);
}
const chave = process.env.ELEVENLABS_API_KEY;
if (!chave) {
  console.error('ELEVENLABS_API_KEY ausente na variavel de ambiente. Parado.');
  process.exit(4);
}

(async () => {
  const resp = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voz)}`, {
    method: 'POST',
    headers: { 'xi-api-key': chave, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text: texto, model_id: modelo }),
  });
  if (!resp.ok) {
    console.error(`ElevenLabs respondeu HTTP ${resp.status}. Nada gravado; nao repetir no mesmo dia.`);
    process.exit(5);
  }
  fs.writeFileSync(path.resolve(saida), Buffer.from(await resp.arrayBuffer()));
  console.log(`OK: ${saida} (${caracteres} caracteres gastos)`);
})().catch((e) => { console.error('Falha de rede ou execucao:', e.message); process.exit(6); });
