// Resumo semanal de consumo do vigia (ordem 43F, 01/01/2027).
// Lê relatorios/logs/consumo-AAAAMMDD.csv (gravado por scripts/vigia-sessao.ps1) dos últimos N dias e
// monta: total de rodadas, custo e tokens; média por tarefa; as 3 tarefas que mais gastaram; sugestão de economia.
// Uso:  node scripts/resumoConsumo.js            (mostra na tela; não grava)
//       node scripts/resumoConsumo.js --aplicar  (acrescenta a seção em relatorios/PENDENTES.md)
const fs = require('fs');
const path = require('path');

const CABECALHO = 'data_hora,rotulo,codigo,duracao_s,tokens_entrada,tokens_saida,custo_usd';

// Lê um CSV de consumo; linhas inválidas são ignoradas.
function lerLinhas(texto) {
  const linhas = texto.split(/\r?\n/).filter((l) => l.trim() && l !== CABECALHO);
  const registros = [];
  for (const l of linhas) {
    const [dataHora, rotulo, codigo, duracao, tin, tout, custo] = l.split(',');
    if (!dataHora || !rotulo) continue;
    const custoNum = Number(custo);
    registros.push({
      dataHora,
      rotulo,
      codigo: Number(codigo),
      duracao: Number(duracao) || 0,
      tokensEntrada: Number(tin) || 0,
      tokensSaida: Number(tout) || 0,
      custo: Number.isFinite(custoNum) ? custoNum : 0,
      semCusto: !Number.isFinite(custoNum),
    });
  }
  return registros;
}

// Resume os registros: totais, média por tarefa e top 3 por custo.
function resumir(registros) {
  const porTarefa = new Map();
  let custo = 0, tin = 0, tout = 0;
  for (const r of registros) {
    custo += r.custo; tin += r.tokensEntrada; tout += r.tokensSaida;
    const t = porTarefa.get(r.rotulo) || { rotulo: r.rotulo, rodadas: 0, custo: 0, tokens: 0 };
    t.rodadas += 1; t.custo += r.custo; t.tokens += r.tokensEntrada + r.tokensSaida;
    porTarefa.set(r.rotulo, t);
  }
  const tarefas = [...porTarefa.values()].map((t) => ({ ...t, mediaCusto: t.rodadas ? t.custo / t.rodadas : 0 }));
  tarefas.sort((a, b) => b.custo - a.custo || b.rodadas - a.rodadas);
  return { rodadas: registros.length, custo, tokensEntrada: tin, tokensSaida: tout, tarefas, top3: tarefas.slice(0, 3) };
}

// Sugestão de economia automática, baseada só nos números (sem juízo clínico).
function sugerir(resumo) {
  if (resumo.rodadas === 0) return 'Sem rodadas no período.';
  const sugestoes = [];
  const total = resumo.custo || 1;
  for (const t of resumo.top3) {
    const parte = Math.round((t.custo / total) * 100);
    if (parte >= 40) sugestoes.push(`"${t.rotulo}" concentra ${parte}% do custo: avaliar advisor (Sonnet) para etapas mecânicas (ordem 43G).`);
  }
  if (!sugestoes.length) sugestoes.push('Nenhuma tarefa concentra mais de 40% do custo; manter a configuração atual.');
  return sugestoes.join(' ');
}

// Monta o texto em Markdown da seção semanal.
function montarSecao(resumo, dataFim, dias) {
  const linhas = [];
  linhas.push(`## Resumo de consumo (últimos ${dias} dias, até ${dataFim})`);
  linhas.push('');
  linhas.push(`- Rodadas: ${resumo.rodadas}`);
  linhas.push(`- Custo informado pelo claude: US$ ${resumo.custo.toFixed(4)}`);
  linhas.push(`- Tokens: entrada ${resumo.tokensEntrada}, saída ${resumo.tokensSaida}`);
  linhas.push('');
  linhas.push('Top 3 tarefas que mais gastaram:');
  for (const t of resumo.top3) {
    linhas.push(`- ${t.rotulo}: ${t.rodadas} rodadas, US$ ${t.custo.toFixed(4)}, média US$ ${t.mediaCusto.toFixed(4)} por rodada`);
  }
  linhas.push('');
  linhas.push(`Sugestão de economia: ${sugerir(resumo)}`);
  return linhas.join('\n') + '\n';
}

// Lê os CSVs dos últimos N dias (inclusive hoje) a partir de uma raiz.
function lerPeriodo(raiz, dias, hoje = new Date()) {
  const registros = [];
  for (let i = 0; i < dias; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - i);
    const aaaa = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const arq = path.join(raiz, 'relatorios', 'logs', `consumo-${aaaa}${mm}${dd}.csv`);
    if (fs.existsSync(arq)) registros.push(...lerLinhas(fs.readFileSync(arq, 'utf8')));
  }
  return registros;
}

module.exports = { lerLinhas, resumir, sugerir, montarSecao, lerPeriodo };

if (require.main === module) {
  const raiz = path.join(__dirname, '..');
  const args = process.argv.slice(2);
  const aplicar = args.includes('--aplicar');
  const diasArg = args.indexOf('--dias');
  const dias = diasArg >= 0 ? Number(args[diasArg + 1]) || 7 : 7;
  const hoje = new Date();
  const dataFim = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  const resumo = resumir(lerPeriodo(raiz, dias, hoje));
  const secao = montarSecao(resumo, dataFim, dias);
  if (!aplicar) {
    process.stdout.write(secao);
    process.stdout.write('\n(dry-run: nada gravado; use --aplicar para acrescentar em relatorios/PENDENTES.md)\n');
  } else {
    const destino = path.join(raiz, 'relatorios', 'PENDENTES.md');
    fs.appendFileSync(destino, '\n' + secao, 'utf8');
    process.stdout.write(`Seção gravada em relatorios/PENDENTES.md (${resumo.rodadas} rodadas).\n`);
  }
}
