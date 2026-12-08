/**
 * Corrige a referência de NR-15 no artigo "Calor extremo no trabalho" (ordem do Dr. Antônio, 07/12/2026 23:30).
 * Regra: calor a céu aberto = NR-9 (Anexo III) + NR-1. NR-15 Anexo 3 (item 1.1.1) não se aplica a fonte natural de calor.
 * Plano e fontes: scripts/correcoes/nr-calor-20261125.json.
 *   node --env-file-if-exists=.env backend/scripts/corrigirNrCalor.js            dry-run (mostra o antes e o depois, não grava)
 *   (acrescente --slug=OUTRO-SLUG para apontar outro artigo; o padrão é o do Calor extremo)
 *   node --env-file-if-exists=.env backend/scripts/corrigirNrCalor.js --aplicar  grava (backup do artigo antes em backups/nr-calor-AAAAMMDD-HHMM/)
 * Só troca trechos EXATOS listados no plano; se algum trecho não for encontrado, nada é gravado.
 * A narração (hash) muda: o artigo fica com a narração pendente até nova geração. O áudio antigo NÃO é apagado.
 */
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const Artigo = require('../models/Artigo');

const RAIZ = path.resolve(__dirname, '../..');
const SLUG = process.argv.find((a) => a.startsWith('--slug='))?.slice('--slug='.length) || 'calor-extremo-trabalho-saude-mental';
const aplicar = process.argv.includes('--aplicar');

const SUBSTITUICOES = [
  { campo: 'resumo', antes: 'O impacto do calor na saúde mental, grupos vulneráveis, NR-15 e medidas de proteção.', depois: 'O impacto do calor na saúde mental, grupos vulneráveis, NR-9 (Anexo III), NR-1 e medidas de proteção.' },
  { campo: 'conteudo', antes: 'respeitar os limites de exposição ao calor previstos na NR-15;', depois: 'seguir as medidas de prevenção ao calor previstas na NR-9 (Anexo III) e o gerenciamento de riscos da NR-1;' },
  { campo: 'conteudo', antes: 'Norma Regulamentadora nº 15 (NR-15), Anexo 3 — limites de exposição ocupacional ao calor.', depois: 'Norma Regulamentadora nº 9 (NR-9), Anexo III — exposição ocupacional ao calor.' },
];

function aplicarNoTexto(texto, s) {
  const n = texto.split(s.antes).length - 1;
  return { n, novo: n === 1 ? texto.replace(s.antes, s.depois) : texto };
}

(async () => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI ausente (defina no .env local; o script não lê o .env)');
  await mongoose.connect(process.env.MONGODB_URI);
  const doc = await Artigo.findOne({ slug: SLUG });
  if (!doc) {
    // Diagnóstico sem segredos: nome do banco e slugs parecidos (a URI não é impressa).
    const parecidos = await Artigo.find({ slug: /calor/i }, { slug: 1, _id: 0 }).lean();
    console.log(`banco conectado: ${mongoose.connection.name}`);
    console.log(`slugs com "calor" neste banco: ${parecidos.map((d) => d.slug).join(', ') || 'nenhum'}`);
    throw new Error(`artigo ${SLUG} não encontrado`);
  }

  const atual = { resumo: doc.resumo || '', conteudo: doc.conteudo || '' };
  const novo = { ...atual };
  let ok = true;
  for (const s of SUBSTITUICOES) {
    const r = aplicarNoTexto(novo[s.campo], s);
    console.log(`[${s.campo}] ocorrências do trecho antigo: ${r.n}${r.n === 1 ? '' : '  <- ERRO: precisa ser exatamente 1'}`);
    if (r.n !== 1) ok = false;
    novo[s.campo] = r.novo;
  }
  const restaNR15 = (novo.resumo + novo.conteudo).match(/NR-15/g);
  console.log(`NR-15 restante após a troca: ${restaNR15 ? restaNR15.length : 0}`);
  if (!ok || restaNR15) { console.log('Nada gravado: trechos não batem com o plano.'); process.exit(1); }

  if (!aplicar) { console.log('DRY-RUN: nada gravado. Para gravar: --aplicar'); process.exit(0); }

  const agora = new Date();
  const p2 = (x) => String(x).padStart(2, '0');
  const stamp = `${agora.getFullYear()}${p2(agora.getMonth() + 1)}${p2(agora.getDate())}-${p2(agora.getHours())}${p2(agora.getMinutes())}`;
  const dir = path.join(RAIZ, 'backups', `nr-calor-${stamp}`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${SLUG}.antes.json`), JSON.stringify(doc.toObject(), null, 2));
  doc.resumo = novo.resumo;
  doc.conteudo = novo.conteudo;
  await doc.save();
  console.log(`GRAVADO. backup: ${path.relative(RAIZ, dir)}`);
  await mongoose.disconnect();
})().catch(async (e) => { console.error('ERRO:', e.message); await mongoose.disconnect().catch(() => {}); process.exit(1); });
