/**
 * Corrige o link da Portaria GM/MS nº 1.999/2023 nos artigos publicados (ordem do Dr., 07/12/2026 06:50).
 * Troca só a URL: de `in.gov.br/en/web/dou/...` para `in.gov.br/web/dou/...` (link oficial do DOU).
 *
 *   node --env-file-if-exists=.env scripts/corrigirLinkPortaria.js              dry-run (padrão): não grava nada
 *   node --env-file-if-exists=.env scripts/corrigirLinkPortaria.js --aplicar    faz backup dos artigos e grava
 *
 * Trava: a narração (backend/lib/narracao.js) não pode mudar. Se o hash do texto de narração mudar em algum
 * artigo, o script para sem gravar nele. Backup em backups/portaria-link-AAAAMMDD-HHMM/ antes de qualquer gravação.
 */
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const Artigo = require('../backend/models/Artigo.js');
const { textoParaNarracao, hashNarracao } = require('../backend/lib/narracao.js');

const OLD = 'https://www.in.gov.br/en/web/dou/-/portaria-gm/ms-n-1.999-de-27-de-novembro-de-2023-526629116';
const NEW = 'https://www.in.gov.br/web/dou/-/portaria-gm/ms-n-1.999-de-27-de-novembro-de-2023-526629116';
const aplicar = process.argv.includes('--aplicar');

// Percorre o documento e devolve os caminhos (dotted) de strings que contêm OLD.
function caminhosComOld(obj, prefixo = '', saida = []) {
  if (typeof obj === 'string') { if (obj.includes(OLD)) saida.push(prefixo); return saida; }
  if (Array.isArray(obj)) { obj.forEach((v, i) => caminhosComOld(v, `${prefixo}.${i}`, saida)); return saida; }
  if (obj && typeof obj === 'object' && !(obj instanceof Date)) {
    for (const k of Object.keys(obj)) if (k !== '_id') caminhosComOld(obj[k], prefixo ? `${prefixo}.${k}` : k, saida);
  }
  return saida;
}
const pegar = (obj, caminho) => caminho.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

(async () => {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB || 'drsaudemental', serverSelectionTimeoutMS: 10000 });
  // Procura em todo o documento (conteúdo, referências etc.), filtrando em JS.
  const alvo = (await Artigo.find({}).lean()).filter((d) => JSON.stringify(d).includes(OLD));
  console.log(`artigos com o link antigo: ${alvo.length} (${aplicar ? 'APLICAR' : 'dry-run'})`);

  const pasta = path.join(__dirname, '..', 'backups', `portaria-link-${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}`);
  let erros = 0;
  for (const d of alvo) {
    const caminhos = caminhosComOld(d);
    const hashAntes = hashNarracao(textoParaNarracao(d));
    const novo = { ...d };
    const sets = {};
    for (const c of caminhos) {
      const v = pegar(d, c);
      sets[c] = v.split(OLD).join(NEW);
    }
    // Simula a troca no objeto para checar a narração depois.
    for (const c of caminhos) {
      const partes = c.split('.');
      let o = novo;
      for (let i = 0; i < partes.length - 1; i++) o = o[partes[i]];
      o[partes[partes.length - 1]] = sets[c];
    }
    const hashDepois = hashNarracao(textoParaNarracao(novo));
    const mesmaNarracao = hashAntes === hashDepois;
    console.log(`- ${d.slug}: campos ${caminhos.length} · narração ${mesmaNarracao ? 'igual' : 'MUDA'}`);
    if (!mesmaNarracao) { erros++; console.log('  ERRO: hash de narração muda; artigo não será gravado.'); continue; }
    if (!aplicar) continue;

    fs.mkdirSync(pasta, { recursive: true });
    fs.writeFileSync(path.join(pasta, `${d.slug}.json`), JSON.stringify(d, null, 2), 'utf8');
    const verif = JSON.parse(fs.readFileSync(path.join(pasta, `${d.slug}.json`), 'utf8'));
    if (verif.slug !== d.slug) { erros++; console.log('  ERRO: backup não confere; não gravado.'); continue; }
    await Artigo.updateOne({ _id: d._id }, { $set: sets });
    const depois = await Artigo.findById(d._id).lean();
    const restou = JSON.stringify(depois).includes(OLD);
    console.log(`  gravado · link antigo restante: ${restou ? 'SIM' : 'não'}`);
    if (restou) erros++;
  }
  if (aplicar) console.log(`backup: ${pasta}`);
  console.log(erros ? `FALHAS: ${erros}` : 'OK');
  await mongoose.disconnect();
  process.exit(erros ? 1 : 0);
})().catch((e) => { console.error('ERRO', e.message); process.exit(1); });
