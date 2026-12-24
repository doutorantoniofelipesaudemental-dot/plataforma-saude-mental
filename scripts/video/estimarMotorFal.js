// Dry-run: estima custo por capitulo com o motor fal.ai escolhido por plano. Nao chama API, nao le chave.
// Uso: node scripts/video/estimarMotorFal.js <planos.json> [--qualidade 480p]
// planos.json: [{ "id": "cap1-p1", "tipo": "dialogo", "personagens": 1, "segundos": 6 }, ...]
const fs = require('node:fs');
const path = require('node:path');
const { estimarCapitulo } = require('../../backend/lib/video/motorFal.js');

const args = process.argv.slice(2);
const arquivo = args.find((a) => !a.startsWith('--'));
const iq = args.indexOf('--qualidade');
const qualidade = iq >= 0 ? args[iq + 1] : undefined;

if (!arquivo) {
  console.error('Uso: node scripts/video/estimarMotorFal.js <planos.json> [--qualidade 480p]');
  process.exit(2);
}
const planos = JSON.parse(fs.readFileSync(path.resolve(arquivo), 'utf8'));
const r = estimarCapitulo(planos, qualidade ? { qualidade } : {});
console.log(JSON.stringify(r, null, 2));
console.log(`\nDRY-RUN: ${planos.length} planos, ${r.segundosTotal}s, estimativa US$ ${r.custoTotalUSD.toFixed(3)}` +
  (r.pendentes.length ? ` (sem motor: ${r.pendentes.join(', ')})` : ''));
