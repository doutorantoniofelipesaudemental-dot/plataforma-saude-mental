/**
 * Correções aprovadas pelo Dr. Antônio (ordem 18/12/2026, 20:00, item 1). Funções puras: sem banco e sem rede.
 *  - títulos "Saúde mental do idoso: ..." viram "Saúde mental da pessoa idosa: ..." (slug mantido);
 *  - corpo: só as frases exatas com concordância segura são trocadas; o resto de "idoso" (singular) vai para revisão;
 *  - tema da "Saúde mental na indústria": de "habitos-sono" para "cuidar-de-quem-cuida" (tema "Cuidadores e Trabalho").
 * A narração depende do corpo (hash de voz + texto narrado): a correção do corpo deixa o áudio desatualizado. Isso é reportado.
 */

const TITULOS = {
  'saude-mental-idoso': { de: 'Saúde mental do idoso: o que toda família precisa saber', para: 'Saúde mental da pessoa idosa: o que toda família precisa saber' },
  'saude-mental-idoso-consulta': { de: 'Saúde mental do idoso: rastreio na consulta de rotina', para: 'Saúde mental da pessoa idosa: rastreio na consulta de rotina' },
};

const TEMAS = {
  'saude-mental-industria-chao-fabrica': { de: 'habitos-sono', para: 'cuidar-de-quem-cuida' },
};

// Trocas exatas e seguras (concordância conferida no texto publicado).
const FRASES = [
  [/\bSaúde mental do idoso\b/g, 'Saúde mental da pessoa idosa'],
  [/\bsaúde mental do idoso\b/g, 'saúde mental da pessoa idosa'],
  [/\bpelo idoso\b/g, 'pela pessoa idosa'],
  [/\bdo idoso\b/g, 'da pessoa idosa'],
  [/\bno idoso\b/g, 'na pessoa idosa'],
];

// O que ficou para revisão humana (singular "idoso" fora das frases acima).
const RESTO_SINGULAR = /\b(?:o|no|ao|um|este|esse|aquele) idoso\b|\bidoso (?:que|com|sem)\b/g;

/** Lista as ocorrências do singular que não foram trocadas automaticamente, com contexto curto. */
function pendenciasSingular(texto) {
  const out = [];
  const re = new RegExp(RESTO_SINGULAR.source, 'g');
  let m;
  while ((m = re.exec(texto))) {
    out.push(texto.slice(Math.max(0, m.index - 30), m.index + m[0].length + 20).replace(/\s+/g, ' '));
  }
  return out;
}

/**
 * Plano de correção de um artigo. Devolve os campos a gravar, o que mudou e o que fica para revisão.
 * @param {{slug:string, titulo?:string, conteudo?:string, tema?:string}} doc
 */
function planejarCorrecao(doc) {
  const set = {};
  const mudancas = [];
  const pendencias = [];

  const titulo = TITULOS[doc.slug];
  if (titulo) {
    if (doc.titulo !== titulo.de) pendencias.push(`título atual diferente do esperado: "${doc.titulo}"`);
    else { set.titulo = titulo.para; mudancas.push({ campo: 'titulo', de: titulo.de, para: titulo.para }); }
  }

  const tema = TEMAS[doc.slug];
  if (tema) {
    if (doc.tema === tema.de) { set.tema = tema.para; mudancas.push({ campo: 'tema', de: tema.de, para: tema.para }); }
    else pendencias.push(`tema atual diferente do esperado: "${doc.tema}"`);
  }

  if (typeof doc.conteudo === 'string' && doc.conteudo && titulo) {
    let novo = doc.conteudo;
    let trocas = 0;
    for (const [re, para] of FRASES) {
      novo = novo.replace(re, (x) => { trocas += 1; return para; });
    }
    if (trocas > 0) { set.conteudo = novo; mudancas.push({ campo: 'conteudo', trocas }); }
    pendencias.push(...pendenciasSingular(novo).map((c) => `revisar concordância: …${c}…`));
  }

  return { slug: doc.slug, set, mudancas, pendencias, narracaoDesatualizada: Boolean(set.conteudo) };
}

module.exports = { planejarCorrecao, TITULOS, TEMAS, FRASES, pendenciasSingular };
