// Assinatura de mídias sociais (3 linhas), trilha a -22 dB e Podcast na auditoria do Instagram;
// o bloco de 5 linhas com as pós-graduações fica para a landing page e o rodapé do portal.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const aud = require('../../backend/scripts/auditoriaInstagram');
const { IDENTIFICACAO_COMPLETA, AVISO_CFM } = require('../../backend/lib/conformidadeCfm');
const { IDENTIFICACAO_3_LINHAS } = require('../../backend/lib/legendaInstagram');

const RAIZ = path.join(__dirname, '..', '..');
const peca = (rodape, extra = '') => `## Stories\n\nConvite para a mentoria.\n${extra}\n\n${rodape}\n\n${AVISO_CFM}\n`;
const codigos = (md) => aud.auditarTexto(md).falhas.map((f) => f.codigo);

test('as 3 linhas do padrão social são as três primeiras do bloco completo', () => {
  // Desde 15/10/2026 a assinatura curta das mídias sociais (CRM, RQE, PAP e APS, com "·") difere das 3 primeiras do padrão completo
  // (com "—"): as duas formas são aceitas na auditoria social, e o bloco completo traz a TCC.
  const completo = IDENTIFICACAO_COMPLETA.split('\n');
  assert.equal(IDENTIFICACAO_3_LINHAS.split('\n').length, 3);
  assert.ok(completo[3].includes('Terapia Cognitivo-Comportamental'));
  assert.match(completo[0], /CRM-BA 41322/);
  assert.match(IDENTIFICACAO_3_LINHAS, /RQE 26638/);
});

test('assinatura de 3 linhas passa, sem exigir as pós-graduações', () => {
  assert.deepEqual(codigos(peca(IDENTIFICACAO_3_LINHAS)), []);
  assert.deepEqual(codigos(peca(IDENTIFICACAO_COMPLETA)), []);
});

test('assinatura abreviada ou fora do padrão é reprovada, e a autocorreção acrescenta o padrão', () => {
  const abreviada = 'Dr. Antônio Felipe — CRM-BA 41322 | RQE 26638\nMédico Esp. em Medicina de Família e Comunidade\nAtua em Pronto Atendimento Psiquiátrico (PAP) e na Atenção Primária à Saúde (APS)';
  const md = peca(abreviada);
  assert.deepEqual(codigos(md), ['assinatura']);
  const r = aud.autocorrigirTexto(md);
  assert.deepEqual(r.inseridos, ['assinatura CFM (3 linhas)']);
  assert.deepEqual(codigos(r.texto), []);
});

test('trilha só pode estar a -22 dB', () => {
  assert.deepEqual(codigos(peca(IDENTIFICACAO_3_LINHAS, '**Trilha de fundo:** lo-fi suave, -22 dB.')), []);
  const ruim = aud.auditarTexto(peca(IDENTIFICACAO_3_LINHAS, '**Trilha de fundo:** lo-fi suave a -18dB.')).falhas.filter((f) => f.codigo === 'trilha');
  assert.equal(ruim.length, 1);
  assert.match(ruim[0].mensagem, /-18 dB/);
  assert.ok(codigos(peca(IDENTIFICACAO_3_LINHAS, 'Trilha a -12 dB.')).includes('trilha'));
});

test('Podcast e "Vídeo" são peças e exigem o CTA de Mentoria', () => {
  const md = `## Podcast (3 min)\n\nSem convite.\n\n## Vídeo\n\nAgende uma mentoria.\n\n${IDENTIFICACAO_3_LINHAS}\n\n${AVISO_CFM}\n`;
  const r = aud.auditarTexto(md);
  assert.deepEqual(r.formatos, ['Podcast', 'Reels']);
  assert.deepEqual(r.falhas.map((f) => f.peca), ['Podcast: Podcast (3 min)']);
});

test('roteiro-modelo multimídia: quatro formatos, -22 dB, aviso de IA, CVV 188/SAMU 192 e auditoria limpa', () => {
  const md = fs.readFileSync(path.join(RAIZ, 'CONTEUDO_INSTAGRAM', 'MODELO_ROTEIRO_MULTIMIDIA.md'), 'utf8');
  const r = aud.auditarTexto(md);
  assert.deepEqual(r.falhas, []);
  assert.deepEqual(r.formatos, ['Carrossel', 'Reels', 'Stories', 'Podcast']);
  assert.ok(md.includes(AVISO_CFM));
  assert.match(md, /CVV 188/);
  assert.match(md, /SAMU 192/);
  assert.ok(md.includes(IDENTIFICACAO_3_LINHAS));
  assert.ok(!md.includes('Pós-graduação'));
  assert.doesNotMatch(md, /Antonio/);
});

test('landing page e portal mantêm o bloco de 5 linhas com as pós-graduações', () => {
  const landing = fs.readFileSync(path.join(RAIZ, 'apps', 'plataforma-saude-mental', 'app', 'mentoria', 'LandingMentoria.jsx'), 'utf8');
  for (const linha of IDENTIFICACAO_COMPLETA.split('\n')) assert.ok(landing.includes(linha), `landing sem: ${linha}`);
  const index = fs.readFileSync(path.join(RAIZ, 'public', 'index.html'), 'utf8');
  assert.ok(index.includes('Terapia Cognitivo-Comportamental'));
});

// Regra vigente (14/10/2026, revoga o §F antigo): "Antônio" COM acento em textos e artes; "Antonio Felipe" sem acento é ERRO.
// Sem exceção (15/10/2026): vale também para a /links e o material de marca. Só endereços, @, e-mail e nomes técnicos (ex.: pt-BR-AntonioNeural) ficam sem acento.
// Exceção permanente (15/10/2026): "Antonio Felipe Garabito Jr." (dedicatória ao filho em public/index.html) é nome de outra pessoa.
const SEM_ACENTO = /Antonio Felipe(?! Garabito Jr\.)|ANTONIO FELIPE/;

test('o nome do médico leva acento nos arquivos de identidade e nos geradores de arte e legenda', () => {
  for (const rel of ['post_instagram.py', 'reels_automation/src/llm_ollama.py', 'backend/lib/carrossel.js', 'backend/lib/legendaInstagram.js', 'backend/lib/conformidadeCfm.js', 'backend/lib/redesV2/arte.js', 'backend/lib/redesV2/conteudo.js']) {
    assert.doesNotMatch(fs.readFileSync(path.join(RAIZ, rel), 'utf8'), SEM_ACENTO, rel);
  }
});

test('nenhum texto do projeto usa "Dr. Antonio Felipe" sem acento (CLAUDE.md, /links, app Next, geradores)', () => {
  for (const rel of ['CLAUDE.md', 'public/index.html', 'public/links.html', 'apps/plataforma-saude-mental/app/links/page.js', 'public/artigo.html', 'public/blog.html', 'public/instagram.html']) {
    assert.doesNotMatch(fs.readFileSync(path.join(RAIZ, rel), 'utf8'), SEM_ACENTO, rel);
  }
});

test('a dedicatória "Antonio Felipe Garabito Jr." (filho) fica exatamente como está, sem acento, e está registrada no CLAUDE.md', () => {
  const index = fs.readFileSync(path.join(RAIZ, 'public', 'index.html'), 'utf8');
  assert.ok(index.includes('<strong>Antonio Felipe Garabito Jr.</strong>, por serem a base de tudo o que construo.'));
  assert.match(fs.readFileSync(path.join(RAIZ, 'CLAUDE.md'), 'utf8'), /Antonio Felipe Garabito Jr\.[^\n]*grafia preservada/);
});


test('a assinatura das artes novas das redes traz "Antônio" com acento e a fonte tem todos os glifos', () => {
  const { ASSINATURA, glifosAusentes } = require('../../backend/lib/redesV2/arte');
  const { FONTE_SANS, FONTE_SERIF } = require('../../backend/lib/carrossel');
  assert.match(ASSINATURA.join(' '), /Antônio Felipe/);
  assert.doesNotMatch(ASSINATURA.join(' '), SEM_ACENTO);
  assert.deepEqual(glifosAusentes(ASSINATURA, FONTE_SANS), []);
  assert.deepEqual(glifosAusentes(ASSINATURA, FONTE_SERIF), []);
  assert.ok(glifosAusentes(['\u{1F600}'], FONTE_SANS).length > 0, 'detector de glifo ausente deve apontar o que a fonte não tem');
});
