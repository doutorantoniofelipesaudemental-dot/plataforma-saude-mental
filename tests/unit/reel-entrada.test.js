// Entrada de Reel em redes_v2 (ordem do Dr. Antônio, 16/12/2026): checagem pelo vídeo (URL da Release + sha256), sem imagens.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { legendaDoPacote, montarEntradaReel, problemasReel } = require('../../backend/lib/redesV2/reelEntrada');

const RAIZ = path.join(__dirname, '..', '..');
const URL_OK = 'https://github.com/doutorantoniofelipesaudemental-dot/plataforma-saude-mental/releases/download/serie-t1-20261216/cap1-reels-9x16.mp4';
const SHA = 'a'.repeat(64);
const LEGENDA_OK = [
  'Quando alguém que a gente ama diz que é só cansaço...',
  '',
  'Dr. Antônio Felipe — Médico — CRM-BA 41322',
  'Especialista em Medicina de Família e Comunidade — RQE 26638',
  'Atua em Pronto Atendimento Psiquiátrico (PAP) e na Atenção Primária à Saúde (APS)',
  'Pós-graduação em Psiquiatria, Saúde Mental, Atenção Psicossocial, Terapia Cognitivo-Comportamental, Neuropsicologia e Medicina do Trabalho',
  'NÃO ESPECIALISTA',
  '',
  'Texto completo no site: https://www.drantoniofelipemedico.com.br/artigo/como-apoiar-alguem-deprimido',
  '',
  'Conteúdo produzido com apoio de Inteligência Artificial. Resolução CFM 2.454/2026.',
  'Conteúdo educativo, não substitui consulta. Orientação geral: respeitam-se sempre os protocolos hospitalares, do Pronto Atendimento (PA) e da rede de saúde locais.',
  'Em crise: CVV 188 · SAMU 192',
].join('\n');

test('legendaDoPacote tira o cabeçalho interno "Post · ..." e as linhas em branco do começo', () => {
  const bruto = '\n\nPost · Capítulo 1 de 3 · A pergunta (série)\n\nQuando alguém diz...\nfim';
  assert.equal(legendaDoPacote(bruto), 'Quando alguém diz...\nfim');
  assert.equal(legendaDoPacote('Sem cabeçalho\nlinha'), 'Sem cabeçalho\nlinha');
});

test('montarEntradaReel: sem imagens, com URL e sha256 do vídeo, status aprovado-checagem e data', () => {
  const meta = { id: 'reel-serie-cap1-20261216', slug: 'como-apoiar-alguem-deprimido', titulo: 'Cap. 1', dataSugerida: '2026-12-18T23:15:00.000Z', videoUrl: URL_OK, checagem: { videoSha256: SHA } };
  const d = montarEntradaReel(meta, LEGENDA_OK);
  assert.equal(d._id, meta.id);
  assert.equal(d.tipo, 'reel');
  assert.equal(d.status, 'aprovado-checagem');
  assert.deepEqual(d.checagem.hashes, []);
  assert.equal(d.checagem.videoSha256, SHA);
  assert.ok(d.dataSugerida instanceof Date);
  assert.equal(d.dataSugerida.toISOString(), '2026-12-18T23:15:00.000Z');
  assert.equal(d.instagramId, null);
});

test('problemasReel: URL fora da Release, hash ausente e status errado bloqueiam', () => {
  const base = { status: 'aprovado-checagem', videoUrl: URL_OK, checagem: { videoSha256: SHA }, legenda: LEGENDA_OK };
  assert.deepEqual(problemasReel(base), []);
  assert.ok(problemasReel({ ...base, videoUrl: 'https://exemplo.com/v.mp4' }).some((f) => /Release/.test(f)));
  assert.ok(problemasReel({ ...base, checagem: {} }).some((f) => /hash do vídeo/.test(f)));
  assert.ok(problemasReel({ ...base, status: 'pendente' }).some((f) => /status/.test(f)));
});

test('problemasReel: legenda sem a checagem CFM (CVV e aviso de IA) é reprovada', () => {
  const base = { status: 'aprovado-checagem', videoUrl: URL_OK, checagem: { videoSha256: SHA } };
  assert.ok(problemasReel({ ...base, legenda: 'Texto sem nada obrigatório.' }).some((f) => /^legenda:/.test(f)));
});

test('fila.js liga o caminho de Reel: entrada sem imagens, conferência pelo vídeo e publicação por video_url', () => {
  const fila = fs.readFileSync(path.join(RAIZ, 'backend/lib/redesV2/fila.js'), 'utf8');
  assert.match(fila, /if \(meta\.tipo === 'reel'\)/);
  assert.match(fila, /problemasReel\(post\)/);
  assert.match(fila, /publicarReelNoInstagram\(\{ arquivo: null, videoUrl: post\.videoUrl/);
  assert.match(fila, /verificacao\.ok === false/);
});
