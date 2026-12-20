// Regras de sensibilidade das capas (ordem do Dr., 09/12/2026 22:50).
// Gravadas aqui para o gerador e para o agente capista usarem as mesmas regras.
//
// 1) Fundos BANIDOS em qualquer capa: mar, farol, penhasco, tempestade, pessoas nas pedras,
//    sombras de figuras, porta com mochila de criança, cama com lençol escuro, cenas lúdicas
//    (giz de cera, arco-íris), silhuetas de pessoas.
// 2) Temas SENSÍVEIS (suicídio, violência, abuso, assédio, luto, morte, crise) usam SÓ fundos
//    neutros e calmos (janela com luz da manhã, plantas, mãos com xícara, livros, cozinha vazia).
//    Também sem mar, sombras de pessoas, objetos de criança, camas e cenas lúdicas.
// 3) Título NUNCA com reticências: se não couber em 4 linhas, reduz a fonte até o mínimo legível;
//    se nem assim couber, a capa não é gerada (o artigo sai do lote).

const FUNDOS_BANIDOS = [
  '05-04-169', // farol sobre pedras, ondas e figuras
  '01-03-169', // porta com mochila de criança
  'BR-sono-quarto-noite-169', // cama com lençol escuro
  '01-06-169', // desenho com arco-íris e giz de cera (lúdico)
  '07-02-169', // silhuetas de pessoas
  '05-03-169', // silhuetas de adulto e criança na porta
  '05-05-169', // tempestade, figuras e mãos no parapeito
  '04-01-169', // pessoa em primeiro plano
  '04-03-169', // escritório com pessoas ao fundo
  '06-01-169', // cama com peixe azul de brinquedo (ordem 09/12 23:05)
];

// Só proibidos nos temas sensíveis (objetos de criança, camas, mar).
const FUNDOS_BANIDOS_SENSIVEIS = [
  '02-01-169', // berço vazio
  '02-02-169', // sapatinho de tricô
  '02-04-169', // roupinhas de bebê sobre a cama
  '01-02-169', // mesa de escola com lápis
  'BR-celulares-cesta-169', // celulares e livros de estante infantil
  'BR-varanda-rede-tarde-169', // vista para o mar
];

// Fundos neutros e calmos: o único pool usado nos temas sensíveis.
const FUNDOS_NEUTROS = [
  'BR-sono-amanhecer-cortina-169',
  '03-01-169',
  '03-02-169',
  '03-03-169',
  'BR-cozinha-vazia-manha-169',
  'BR-ansiedade-maos-xicara-169',
  '02-03-169',
  '07-01-169',
  'BR-transicao-nublado-sol-169',
  'BR-equilibrio-diario-escrita-169',
  'BR-trabalho-pausa-respirar-169',
  '04-02-169',
  '05-06-169',
  '05-07-169',
];

// Temas sensíveis: suicídio, violência, abuso, assédio, luto, morte e crise.
const TITULO_SENSIVEL_RE = /su[ií]c[ií]d|viol|abus|ass[eé]dio|luto|morte|morr|crise|autoles/i;

const TAMANHOS_TITULO = [56, 52, 48, 44, 40];

function eSensivel(titulo, slug = '') {
  return TITULO_SENSIVEL_RE.test(`${titulo} ${slug}`);
}

/** Nome do fundo (sem extensão) está permitido para a capa? */
function fundoPermitido(nome, sensivel) {
  if (FUNDOS_BANIDOS.includes(nome)) return false;
  if (sensivel) return FUNDOS_NEUTROS.includes(nome) && !FUNDOS_BANIDOS_SENSIVEIS.includes(nome);
  return true;
}

/**
 * Maior tamanho de fonte (do TAMANHOS_TITULO) em que o título cabe em `maxLinhas` sem reticências.
 * `quebrar(tamanho)` devolve as linhas do título nesse tamanho. Retorna { tamanho, linhas } ou null.
 */
function ajustarTitulo(quebrar, maxLinhas = 4) {
  for (const tamanho of TAMANHOS_TITULO) {
    const linhas = quebrar(tamanho);
    if (linhas.length <= maxLinhas && !linhas.some((l) => l.endsWith('…'))) return { tamanho, linhas };
  }
  return null;
}

// Categorias novas (ordem do Dr., 20/12/2026 12:05): rótulo curto e fundos NEUTROS do pool FUNDOS_NEUTROS.
const ROTULOS_CATEGORIAS = {
  "Empresas & RH": { rotulo: "EMPRESAS E RH", fundos: ["BR-trabalho-pausa-respirar-169", "BR-equilibrio-diario-escrita-169"] },
  "Terceiro Setor & Causas Sociais": { rotulo: "TERCEIRO SETOR E CAUSAS SOCIAIS", fundos: ["BR-cozinha-vazia-manha-169", "BR-transicao-nublado-sol-169"] },
};

module.exports = {
  ROTULOS_CATEGORIAS,
  FUNDOS_BANIDOS,
  FUNDOS_BANIDOS_SENSIVEIS,
  FUNDOS_NEUTROS,
  TITULO_SENSIVEL_RE,
  TAMANHOS_TITULO,
  eSensivel,
  fundoPermitido,
  ajustarTitulo,
};
