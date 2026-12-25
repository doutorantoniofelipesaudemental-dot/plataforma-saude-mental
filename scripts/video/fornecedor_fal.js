'use strict';
// Fornecedor de video fal.ai (ordens do Dr. de 20/12/2026, 23:55 e 23:59).
// SOMENTE DRY-RUN: monta a requisição e estima o custo. Nenhuma chamada de rede.
// Envio real só depois de PR aprovado, chave criada pelo Dr. (nunca no chat) e
// confirmação do esquema na página oficial do fal.ai.

const MOTORES = {
  dialogo: {
    id: 'wan-2.2-14b-speech-to-video',
    endpoint: 'fal-ai/wan/v2.2-14b/speech-to-video',
    precoPorSegundo: { '720p': 0.2, '480p': 0.1 }, // US$ por segundo (ordem 23:59)
    pendente: null,
    uso: 'cena de dialogo com um personagem falando (imagem de referencia aprovada + audio)',
  },
  movimento: {
    id: 'kling-3.0',
    endpoint: null,
    precoPorSegundo: null,
    pendente: 'endpoint e preço a confirmar na página oficial do fal.ai antes de qualquer uso',
    uso: 'cena com movimento ou mais de um personagem',
  },
};

const DURACAO_MAX_PLANO_S = 7; // portão v2: nenhum plano acima de 7 s
const RESOLUCOES = ['720p', '480p'];

function validarPlano(plano) {
  if (!plano || typeof plano !== 'object') throw new Error('plano inválido');
  const d = Number(plano.duracaoS);
  if (!(d > 0 && d <= DURACAO_MAX_PLANO_S)) {
    throw new Error(`duracaoS deve estar entre 0 e ${DURACAO_MAX_PLANO_S} s (recebido: ${plano.duracaoS})`);
  }
  if (!RESOLUCOES.includes(plano.resolucao || '720p')) {
    throw new Error(`resolucao deve ser 720p ou 480p (recebido: ${plano.resolucao})`);
  }
  if (!Number.isInteger(plano.personagens) || plano.personagens < 1) {
    throw new Error('personagens deve ser inteiro >= 1');
  }
  return true;
}

// Dialogo com 1 personagem e sem movimento -> Wan 2.2 S2V. Resto -> Kling 3.0 (pendente).
function escolherMotor(plano) {
  validarPlano(plano);
  const ehDialogo = plano.personagens === 1 && !plano.movimento;
  return ehDialogo ? 'dialogo' : 'movimento';
}

function estimarCustoPlano(plano) {
  const chave = escolherMotor(plano);
  const motor = MOTORES[chave];
  const resolucao = plano.resolucao || '720p';
  if (!motor.precoPorSegundo) {
    return { motor: motor.id, custoUsd: null, pendente: motor.pendente };
  }
  const custo = Number((Number(plano.duracaoS) * motor.precoPorSegundo[resolucao]).toFixed(2));
  return { motor: motor.id, custoUsd: custo, pendente: null };
}

const PROMPT_PADRAO_S2V = "Personagem fala com calma, expressao acolhedora, movimentos naturais de cabeca e rosto, camera parada.";

function montarRequisicao(plano, { imagemUrl, audioUrl, prompt } = {}) {
  const chave = escolherMotor(plano);
  const motor = MOTORES[chave];
  if (motor.pendente) throw new Error(`motor ${motor.id}: ${motor.pendente}`);
  if (!imagemUrl || !audioUrl) throw new Error('imagemUrl e audioUrl são obrigatórios no dialogo');
  const body = {
    image_url: imagemUrl,
    audio_url: audioUrl,
    resolution: plano.resolucao || '720p',
  };
  // Campo obrigatorio no schema oficial do Wan 2.2 S2V (fal-ai/wan/v2.2-14b/speech-to-video).
  body.prompt = String(prompt || PROMPT_PADRAO_S2V);
  return { endpoint: motor.endpoint, body };
}

// Estima um capítulo (lista de planos). tetoUsd opcional.
function estimarCapitulo(planos, { tetoUsd = null } = {}) {
  if (!Array.isArray(planos) || planos.length === 0) throw new Error('capítulo sem planos');
  let total = 0;
  let segundos = 0;
  let pendentes = 0;
  for (const p of planos) {
    const c = estimarCustoPlano(p);
    segundos += Number(p.duracaoS);
    if (c.custoUsd === null) pendentes += 1;
    else total += c.custoUsd;
  }
  const totalUsd = Number(total.toFixed(2));
  return {
    planos: planos.length,
    segundos,
    custoUsd: totalUsd,
    planosPendentes: pendentes,
    acimaDoTeto: tetoUsd !== null && totalUsd > tetoUsd,
  };
}

// CLI: só dry-run. --aplicar é recusado de propósito nesta versão.
function interpretarArgs(argv) {
  const aplicar = argv.includes('--aplicar');
  const arquivo = argv.find((a) => !a.startsWith('--'));
  if (aplicar) {
    throw new Error('--aplicar não implementado: envio real ao fal.ai depende de PR aprovado e chave do Dr.');
  }
  return { modo: 'dry-run', arquivo: arquivo || null };
}

module.exports = {
  MOTORES,
  DURACAO_MAX_PLANO_S,
  validarPlano,
  escolherMotor,
  estimarCustoPlano,
  montarRequisicao,
  estimarCapitulo,
  interpretarArgs,
};

if (require.main === module) {
  const fs = require('node:fs');
  try {
    const { arquivo } = interpretarArgs(process.argv.slice(2));
    if (!arquivo) {
      console.error('uso: node scripts/video/fornecedor_fal.js <capitulo.json> [--tetoUsd=N]');
      process.exit(2);
    }
    const planos = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    const tetoArg = process.argv.find((a) => a.startsWith('--tetoUsd='));
    const tetoUsd = tetoArg ? Number(tetoArg.split('=')[1]) : null;
    const resumo = estimarCapitulo(planos, { tetoUsd });
    console.log(JSON.stringify({ modo: 'dry-run', ...resumo }, null, 2));
  } catch (e) {
    console.error(`erro: ${e.message}`);
    process.exit(1);
  }
}
