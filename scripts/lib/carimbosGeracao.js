// Carimbo gerado_por (ordem do Dr. 09/12/2026, 21:00 e 22:00): toda peça NOVA da série em
// producao-audiovisual/episodios/ precisa de meta.json com gerado_por contendo a cadeia inteira.
// Escopo: só peças criadas a partir de 10/12/2026 (não há efeito retroativo). As peças já existentes
// ficam na linha de base abaixo e não são cobradas.
const fs = require('fs');
const path = require('path');

const CADEIA = ['consultor-cientifico', 'roteirista', 'diretor', 'figurinista-continuidade', 'montador', 'revisor-etico', 'revisor-de-audio'];
const DATA_CORTE = '2026-12-10';
const PASTA = path.join('producao-audiovisual', 'episodios');
const LINHA_BASE = [
  'calor-extremo-trabalho',
  'socorristas-trauma-estresse',
  'transtorno-obsessivo-compulsivo-na-aps-reconhecimento-e-mane',
  'filhos-de-pais-com-transtorno-mental',
  'insonia-consulta-rotina',
  'migracao-haitianos-e-africanos-no-brasil',
  'relato-amigo-de-quarenta-anos',
];

/**
 * Confere os carimbos das peças novas. Retorna { falhas, novas }.
 * Peça nova = pasta em PASTA que não está na LINHA_BASE.
 */
function verificarCarimbos({ raiz, cadeia = CADEIA, corte = DATA_CORTE, linhaBase = LINHA_BASE } = {}) {
  const dir = path.join(raiz, PASTA);
  if (!fs.existsSync(dir)) return { falhas: [], novas: [] };
  const novas = fs.readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !linhaBase.includes(d.name))
    .map((d) => d.name);
  const falhas = [];
  for (const peca of novas) {
    const arq = path.join(dir, peca, 'meta.json');
    if (!fs.existsSync(arq)) { falhas.push(`${peca}: sem meta.json (carimbo gerado_por ausente)`); continue; }
    let meta;
    try { meta = JSON.parse(fs.readFileSync(arq, 'utf8')); } catch (e) { falhas.push(`${peca}: meta.json inválido (${e.message})`); continue; }
    if (!Array.isArray(meta.gerado_por)) { falhas.push(`${peca}: gerado_por ausente ou não é lista`); continue; }
    const faltam = cadeia.filter((etapa) => !meta.gerado_por.includes(etapa));
    if (faltam.length) falhas.push(`${peca}: faltam carimbos ${faltam.join(', ')}`);
    if (!meta.criadoEm || String(meta.criadoEm) < corte) falhas.push(`${peca}: criadoEm ausente ou anterior a ${corte}`);
  }
  return { falhas, novas };
}

module.exports = { verificarCarimbos, CADEIA, DATA_CORTE, LINHA_BASE };
