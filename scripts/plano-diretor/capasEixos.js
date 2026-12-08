// Textos alternativos das capas dos 7 eixos (public/assets/img/eixos/eixo-N.webp): quadros dos vídeos próprios, sem rosto.
'use strict';
const CAPAS = [
  'Ilustração: desenho de sol e arco-íris cercado por giz de cera sobre uma mesa de madeira.',
  'Ilustração: mãos segurando uma xícara ao lado de um sapatinho de bebê.',
  'Ilustração: mãos de uma pessoa idosa regando plantas na janela, com a cidade ao fundo.',
  'Ilustração: sala de trabalho vazia, com mesas, papéis e uma garrafa de água sob a luz da janela.',
  'Ilustração: janela aberta com cortina clara e uma planta, com a luz entrando no quarto.',
  'Ilustração: caneca fumegante e um vaso de planta sobre uma mesa de madeira.',
  'Ilustração: vista de uma cidade à beira-mar com morros ao amanhecer.',
];

/** Figura da capa nas páginas de eixo. */
const figuraCapa = (n) => `  <figure class="capa"><img src="/assets/img/eixos/eixo-${n}.webp" width="1200" height="675" alt="${CAPAS[n - 1]}"><figcaption>Imagem criada com IA.</figcaption></figure>`;
const CSS_CAPA = '  .capa { margin:1rem 0; } .capa img { display:block; width:100%; height:auto; border-radius:.9rem; } .capa figcaption { font-size:.8rem; opacity:.8; margin-top:.25rem; }';

module.exports = { CAPAS, figuraCapa, CSS_CAPA };
