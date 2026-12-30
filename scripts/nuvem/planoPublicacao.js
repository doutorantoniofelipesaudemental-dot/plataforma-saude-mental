/**
 * PLANO DE PUBLICAÇÃO NA NUVEM (somente cálculo, sem rede).
 * Decide, para cada item da fila versionada, se ele PODERIA subir, e por quê não.
 * Regras (ordens do Dr. de 27/12 e 30/12, secao 28):
 *  - só sobe peça com as 3 aprovações (conferidor, chat, Dr.) registradas;
 *  - o hash do arquivo tem de ser igual ao hash aprovado;
 *  - o freio da rede (YOUTUBE_PUBLICACAO_ATIVA / REDES_PUBLICACAO_ATIVA) tem de estar "true";
 *  - item sem status "aprovado" nunca sobe.
 * Esta função NÃO publica, NÃO lê segredos e NÃO faz chamadas de rede.
 */
const FREIO_POR_REDE = {
  youtube: 'YOUTUBE_PUBLICACAO_ATIVA',
  instagram: 'REDES_PUBLICACAO_ATIVA',
};

const APROVACOES_OBRIGATORIAS = ['conferidor', 'chat', 'dr'];

function planejarItem(item, { ambiente = {}, hashAtual = null } = {}) {
  const motivos = [];
  const rede = item && item.rede;
  const freio = FREIO_POR_REDE[rede];

  if (!item || !item.id) motivos.push('item sem id');
  if (!freio) motivos.push(`rede desconhecida: ${rede}`);
  if (item && item.status !== 'aprovado') motivos.push(`status "${item && item.status}" (exige "aprovado")`);

  const aprov = (item && item.aprovacoes) || {};
  for (const etapa of APROVACOES_OBRIGATORIAS) {
    if (aprov[etapa] !== true) motivos.push(`falta aprovação: ${etapa}`);
  }

  if (!item || !item.sha256Aprovado) motivos.push('sha256 aprovado ausente');
  else if (hashAtual === null) motivos.push('arquivo local ausente para conferir o hash');
  else if (hashAtual !== item.sha256Aprovado) motivos.push('hash diferente do aprovado');

  if (freio && String(ambiente[freio] || '').toLowerCase() !== 'true') {
    motivos.push(`freio ${freio} desligado`);
  }

  return {
    id: item && item.id,
    rede,
    situacao: motivos.length === 0 ? 'PRONTO-PARA-SUBIR' : 'BLOQUEADO',
    motivos,
  };
}

function planejarFila(fila, opcoes = {}) {
  const itens = Array.isArray(fila && fila.itens) ? fila.itens : [];
  const planos = itens.map((it) => {
    const hashes = (opcoes.hashes) || {};
    const hashAtual = Object.prototype.hasOwnProperty.call(hashes, it.id) ? hashes[it.id] : null;
    return planejarItem(it, { ambiente: opcoes.ambiente, hashAtual });
  });
  return {
    total: planos.length,
    prontos: planos.filter((p) => p.situacao === 'PRONTO-PARA-SUBIR').length,
    planos,
  };
}

module.exports = { planejarItem, planejarFila, FREIO_POR_REDE, APROVACOES_OBRIGATORIAS };
