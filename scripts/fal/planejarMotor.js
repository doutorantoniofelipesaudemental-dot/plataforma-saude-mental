// Planejador do motor de vídeo via fal.ai (SOMENTE DRY-RUN).
// Não faz chamadas de rede, não lê a chave da API, não gasta créditos.
// Regra (ordem do Dr. 20/12/2026 23:55 e 23:59):
//  - Diálogo de 1 personagem falando -> Wan 2.2 S2V 14B (motor principal).
//  - Movimento ou mais de 1 personagem -> Kling 3.0 (Omni).
// Wan S2V: preço conferido na página oficial do fal.ai em 21/12/2026 (720p US$ 0,20/s; 480p US$ 0,10/s).
// Kling 3.0 Omni: endpoint e preço NÃO confirmados como Kling 3.0 Omni. Candidatos da busca (21/12):
//   fal-ai/kling-video/omni/pro/image-to-video (US$ 0,112/s) e fal-ai/kling-video/v3/pro/image-to-video
//   (US$ 0,112/s sem áudio; US$ 0,168/s com áudio). Ficam fora do total até o Dr. confirmar.

const MOTORES = {
  'wan-2.2-14b-s2v': {
    nome: 'Wan 2.2 S2V 14B (fal.ai)',
    endpoint: 'fal-ai/wan/v2.2-14b/speech-to-video',
    precoPorSegundo: { '720p': 0.2, '480p': 0.1 },
    precoConfirmado: true,
  },
  'kling-3.0': {
    nome: 'Kling 3.0 Omni (fal.ai)',
    endpoint: null, // a confirmar na página oficial antes de qualquer chamada
    candidatos: ['fal-ai/kling-video/omni/pro/image-to-video', 'fal-ai/kling-video/v3/pro/image-to-video'],
    precoPorSegundo: { '720p': null, '480p': null },
    precoConfirmado: false,
  },
};

function escolherMotor(plano) {
  const personagens = Number(plano.personagens || 1);
  if (plano.movimento || personagens > 1) return 'kling-3.0';
  return 'wan-2.2-14b-s2v';
}

function estimarPlano(plano) {
  const motorId = escolherMotor(plano);
  const motor = MOTORES[motorId];
  const resolucao = plano.resolucao || '720p';
  const segundos = Number(plano.segundos || 0);
  const preco = motor.precoPorSegundo[resolucao];
  const custo = preco == null ? null : Math.round(preco * segundos * 100) / 100;
  return { id: plano.id, motor: motorId, endpoint: motor.endpoint, segundos, resolucao, custoUSD: custo };
}

// Resume um capítulo: soma segundos, custo (só dos motores com preço confirmado) e alertas.
function planejarCapitulo(planos, { tetoUSD = 3 } = {}) {
  const itens = planos.map(estimarPlano);
  const segundos = itens.reduce((s, i) => s + i.segundos, 0);
  const pendentes = itens.filter((i) => i.custoUSD === null);
  const custo = itens.reduce((s, i) => s + (i.custoUSD || 0), 0);
  const alertas = [];
  if (pendentes.length) alertas.push(`${pendentes.length} plano(s) sem preço confirmado (Kling 3.0): custo não incluído no total`);
  if (custo > tetoUSD) alertas.push(`custo estimado US$ ${custo.toFixed(2)} acima do teto US$ ${tetoUSD.toFixed(2)}`);
  return {
    planos: itens,
    segundos,
    custoConfirmadoUSD: Math.round(custo * 100) / 100,
    alertas,
    modo: 'dry-run',
  };
}

// Monta o corpo da requisição SEM enviar. O esquema final deve ser lido na página do endpoint antes de chamar.
function montarRequisicao(plano, { imagemUrl, audioUrl } = {}) {
  const motorId = escolherMotor(plano);
  return {
    endpoint: MOTORES[motorId].endpoint,
    corpo: {
      image_url: imagemUrl || '<URL-da-referencia-aprovada>',
      audio_url: motorId === 'wan-2.2-14b-s2v' ? (audioUrl || '<URL-do-audio-ElevenLabs>') : undefined,
      resolution: plano.resolucao || '720p',
      duration_seconds: plano.segundos,
    },
    enviada: false,
  };
}

module.exports = { MOTORES, escolherMotor, estimarPlano, planejarCapitulo, montarRequisicao };

if (require.main === module) {
  // Uso: node scripts/fal/planejarMotor.js <planos.json>   (somente imprime o plano)
  const fs = require('node:fs');
  const arquivo = process.argv[2];
  if (!arquivo) {
    console.error('Uso: node scripts/fal/planejarMotor.js <planos.json>');
    process.exit(2);
  }
  const planos = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  console.log(JSON.stringify(planejarCapitulo(planos), null, 2));
}
