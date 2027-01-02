// Legenda de Reel sem linhas internas (ordem do Dr., 20/12/2026): nada de "Hashtags:", "Texto alternativo:", "Status:" ou "Post ·" no post.
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../../backend/lib/redesV2/reelEntrada');

const PACOTE_ANTIGO = `Post · Reel cap. 3

Quando alguém sabe que precisa de ajuda, mas tem medo de dizer errado...

Capítulo 3 de 3 da série Saúde Mental com Clareza.

Dr. Antônio Felipe — Médico — CRM-BA 41322
Especialista em Medicina de Família e Comunidade — RQE 26638
Atua em Pronto Atendimento Psiquiátrico (PAP) e na Atenção Primária à Saúde (APS)
Pós-graduação em Psiquiatria, Saúde Mental, Atenção Psicossocial, Terapia Cognitivo-Comportamental, Neuropsicologia e Medicina do Trabalho
NÃO ESPECIALISTA

Conteúdo produzido com apoio de ferramentas de inteligência artificial, com revisão e responsabilidade médica final do Dr. Antônio Felipe (Resolução CFM 2.454/2026).
Orientação geral. Os protocolos do Pronto Atendimento e da rede de saúde local sempre prevalecem.
Em crise: CVV 188 · SAMU 192

Hashtags: #SaudeMental #SaudeMentalComClareza #CVV188 #AtencaoPrimaria

Texto alternativo: Vídeo vertical da série "Saúde Mental com Clareza", capítulo 3: Ajude a procurar a UBS. Personagens fictícios. Legendas embutidas.

Status: NÃO PUBLICADO. Publicação só pelo Dr. Antônio.
`;

test('tira linhas internas e mantém o texto do post', () => {
  const l = R.legendaDoPacote(PACOTE_ANTIGO);
  assert.doesNotMatch(l, /^Hashtags:/im);
  assert.doesNotMatch(l, /^Texto alternativo:/im);
  assert.doesNotMatch(l, /^Status:/im);
  assert.doesNotMatch(l, /^Post\s*·/im);
  assert.match(l, /Quando alguém sabe que precisa de ajuda/);
  assert.match(l, /Em crise: CVV 188 · SAMU 192/);
  assert.match(l, /Resolução CFM 2\.454\/2026/);
});

test('hashtags ficam sem rótulo', () => {
  const l = R.legendaDoPacote(PACOTE_ANTIGO);
  assert.match(l, /^#SaudeMental #SaudeMentalComClareza #CVV188 #AtencaoPrimaria$/m);
});

test('texto alternativo sai da legenda e vai para o campo próprio', () => {
  const p = R.partesDoPacote(PACOTE_ANTIGO);
  assert.equal(p.alt, 'Vídeo vertical da série "Saúde Mental com Clareza", capítulo 3: Ajude a procurar a UBS. Personagens fictícios. Legendas embutidas.');
  assert.doesNotMatch(p.legenda, /Vídeo vertical/);
  assert.equal(R.altDoPacote('sem alt nenhum'), null);
});

test('montarEntradaReel grava o alt em alts', () => {
  const meta = { id: 'x', slug: 's', dataSugerida: '2026-12-20T23:15:00.000Z', videoUrl: 'u', checagem: { videoSha256: 'a'.repeat(64) } };
  const p = R.partesDoPacote(PACOTE_ANTIGO);
  assert.deepEqual(R.montarEntradaReel(meta, p.legenda, p.alt).alts, [p.alt]);
  assert.deepEqual(R.montarEntradaReel(meta, p.legenda).alts, []);
});

test('problemasReel reprova legenda com linha interna', () => {
  const post = { status: 'aprovado-checagem', videoUrl: 'https://github.com/doutorantoniofelipesaudemental-dot/plataforma-saude-mental/releases/download/serie-t1-20261216/cap3-reels-9x16.mp4', checagem: { videoSha256: 'a'.repeat(64) }, legenda: 'texto\nStatus: NÃO PUBLICADO' };
  assert.ok(R.problemasReel(post).some((x) => /linha interna/.test(x)));
});
