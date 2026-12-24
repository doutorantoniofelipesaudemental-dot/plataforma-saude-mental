// Escolha de motor de video no fal.ai por tipo de plano e estimativa de custo.
// Somente calculo: nao chama a API, nao le chave e nao gasta credito.
// Regras da ordem do Dr. de 20/12/2026 (23:55 e 23:59): Wan 2.2 S2V 14B para dialogo
// com um personagem falando; Kling 3.0 para movimento ou mais de um personagem.
// Precos: Kling 3.0 Pro = CUSTOS-FAL.md (US$ 0,112/s sem audio); Wan S2V = ordem de 20/12
// (US$ 0,20/s em 720p, US$ 0,10/s em 480p), a CONFERIR na pagina oficial antes de qualquer chamada.

const MOTORES = {
  wan_s2v: {
    endpoint: 'fal-ai/wan/v2.2-14b/speech-to-video',
    precoPorSegundo: { '720p': 0.2, '480p': 0.1 },
    padrao: '720p',
  },
  kling_v3: {
    endpoint: 'fal-ai/kling-video/v3/pro/image-to-video',
    precoPorSegundo: { sem_audio: 0.112, com_audio: 0.168 },
    padrao: 'sem_audio',
  },
};

const TIPOS_DIALOGO = new Set(['dialogo']);
const TIPOS_MOVIMENTO = new Set(['movimento']);

// plano: { tipo: 'dialogo'|'movimento'|'outro', personagens: number, segundos: number }
function escolherMotor(plano) {
  const personagens = Number(plano.personagens ?? 1);
  if (TIPOS_MOVIMENTO.has(plano.tipo) || personagens > 1) {
    return { motor: 'kling_v3', motivo: plano.tipo === 'movimento' ? 'movimento de camera ou de personagem' : 'mais de um personagem' };
  }
  if (TIPOS_DIALOGO.has(plano.tipo) && personagens === 1) {
    return { motor: 'wan_s2v', motivo: 'dialogo com um personagem falando' };
  }
  return { motor: null, motivo: `tipo "${plano.tipo}" fora das regras de motor (revisar com o Dr.)` };
}

function custoPlano(plano, { motor, qualidade } = {}) {
  const escolha = motor ? { motor, motivo: 'forcado' } : escolherMotor(plano);
  if (!escolha.motor) return { ...escolha, segundos: Number(plano.segundos), custoUSD: null };
  const cfg = MOTORES[escolha.motor];
  const modo = qualidade ?? cfg.padrao;
  const preco = cfg.precoPorSegundo[modo];
  if (preco === undefined) throw new Error(`modo "${modo}" inexistente para ${escolha.motor}`);
  const segundos = Number(plano.segundos);
  return { ...escolha, endpoint: cfg.endpoint, modo, segundos, custoUSD: Math.round(segundos * preco * 1000) / 1000 };
}

// planos: lista de planos de um capitulo. Retorna total e custo por motor. Itens sem motor vao para 'pendentes'.
function estimarCapitulo(planos, opcoes = {}) {
  const linhas = planos.map((p) => ({ planoId: p.id ?? null, ...custoPlano(p, opcoes) }));
  const total = linhas.reduce((s, l) => s + (l.custoUSD ?? 0), 0);
  const porMotor = {};
  for (const l of linhas) {
    if (!l.motor) continue;
    porMotor[l.motor] = Math.round(((porMotor[l.motor] ?? 0) + (l.custoUSD ?? 0)) * 1000) / 1000;
  }
  return {
    linhas,
    pendentes: linhas.filter((l) => !l.motor).map((l) => l.planoId),
    segundosTotal: linhas.reduce((s, l) => s + l.segundos, 0),
    custoTotalUSD: Math.round(total * 1000) / 1000,
    porMotor,
  };
}

module.exports = { MOTORES, escolherMotor, custoPlano, estimarCapitulo };
