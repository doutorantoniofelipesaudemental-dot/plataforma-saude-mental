#!/usr/bin/env node
// Conferidor de video (ORDENS-DO-DR secao 1 e 10; padrao em relatorios/PADRAO-QUALIDADE.md).
// Uso: node scripts/conferir-video.js <video.mp4> --srt <legenda-ou-transcricao.srt> --faixa <min>-<max> [--endereco-na-tela] [--relatorio <arquivo.md>] [--folha <png> [--original <mp4>]]
// Sai com codigo 1 se houver reprovacao. Nao altera nenhum arquivo, exceto o relatorio pedido.
// Sem dependencias: usa ffprobe e ffmpeg (ebur128) por spawn com argumentos em lista, sem shell.

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const URL_PORTAL = 'www.drantoniofelipemedico.com.br';
const LUFS_ALVO = -14;
const LUFS_TOL = 1;
const TRUE_PEAK_MAX = -2;

// Frases proibidas no texto (legenda/transcricao). Erro de telefone de ajuda reprova sempre.
const FRASES_PROIBIDAS = [
  { re: /\bsint[eé]tic[oa]s?\b/i, motivo: 'palavra "sintetico" (usar "apoio de Inteligencia Artificial")' },
  { re: /\b8[\s-]?8\b|\b9[\s-]?2\b/, motivo: 'telefone de ajuda incorreto (use 188 e 192)' },
  { re: /\bwa\.me\b|whatsapp/i, motivo: 'mensageria de terceiros proibida' },
  { re: /marcar (a )?consulta|agende (uma )?consulta|atendimento particular/i, motivo: 'oferta de consulta proibida' },
  { re: /\bpsiquiatra\b.{0,20}(Dr\.|Doutor)|(Dr\.|Doutor)\s+Ant[oô]nio.{0,30}\bpsiquiatra\b/i, motivo: 'titulo "psiquiatra" junto do nome do Dr.' },
];

function arg(name) {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : null;
}

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw r.error;
  return { code: r.status, out: r.stdout || '', err: r.stderr || '' };
}

function probe(video) {
  const r = run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', video]);
  if (r.code !== 0) throw new Error('ffprobe falhou: ' + r.err.trim());
  return JSON.parse(r.out);
}

function medirAudio(video) {
  // ebur128 com true peak; o resumo sai no stderr.
  const r = run('ffmpeg', ['-hide_banner', '-nostats', '-i', video, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const txt = r.err;
  const resumo = txt.slice(txt.lastIndexOf('Summary:'));
  const lufs = /I:\s+(-?[\d.]+)\s+LUFS/.exec(resumo);
  const tp = /Peak:\s+(-?[\d.]+)\s+dBFS/.exec(resumo.slice(resumo.indexOf('True peak')));
  return {
    lufs: lufs ? parseFloat(lufs[1]) : null,
    truePeak: tp ? parseFloat(tp[1]) : null,
  };
}

function lerFimSrt(file) {
  // Ordem 52 (01/01/2027): tempo final da ultima legenda, em segundos (proxy do fim da fala).
  const fim = (t) => { const m = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(t); return m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / 1000 : 0; };
  let max = 0;
  for (const l of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /-->\s*(\S+)/.exec(l);
    if (m) max = Math.max(max, fim(m[1]));
  }
  return max;
}

function lerSrt(file) {
  // Remove numeracao e tempos; devolve so o texto falado/legendado.
  const bruto = fs.readFileSync(file, 'utf8');
  return bruto
    .split(/\r?\n/)
    .filter((l) => l.trim() && !/^\d+$/.test(l.trim()) && !/-->/.test(l))
    .join(' ');
}

// Folha de contato: 1 quadro a cada 10 s do video (e do original, se informado), lado a lado.
function gerarFolha(video, original, saida) {
  const tile = (src, out) => run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src,
    '-vf', 'fps=1/10,scale=180:320,tile=10x1', '-frames:v', '1', out]);
  if (!original) {
    const r = tile(video, saida);
    if (r.code !== 0) throw new Error('folha falhou: ' + r.err.trim());
    return;
  }
  const tmpA = saida + '.a.png', tmpB = saida + '.b.png';
  if (tile(video, tmpA).code !== 0 || tile(original, tmpB).code !== 0) throw new Error('folha falhou');
  const r = run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmpB, '-i', tmpA,
    '-filter_complex', 'vstack', '-frames:v', '1', saida]);
  fs.unlinkSync(tmpA); fs.unlinkSync(tmpB);
  if (r.code !== 0) throw new Error('folha falhou: ' + r.err.trim());
}

function main() {
  const video = process.argv[2];
  if (!video || video.startsWith('--')) {
    console.error('Uso: node scripts/conferir-video.js <video.mp4> --srt <arquivo.srt> --faixa <min>-<max>');
    process.exit(2);
  }
  const srt = arg('--srt');
  const faixa = (arg('--faixa') || '').split('-').map(Number);
  const relatorio = arg('--relatorio');
  const folha = arg('--folha');
  const original = arg('--original');
  const falhas = [];
  const ok = [];

  const info = probe(video);
  const v = info.streams.find((s) => s.codec_type === 'video');
  const dur = parseFloat(info.format.duration);

  // Duracao
  if (faixa.length === 2 && !isNaN(faixa[0])) {
    if (dur < faixa[0] || dur > faixa[1]) falhas.push(`duracao ${dur.toFixed(1)} s fora da faixa ${faixa[0]}-${faixa[1]} s`);
    else ok.push(`duracao ${dur.toFixed(1)} s dentro da faixa`);
  } else {
    falhas.push('faixa de duracao nao informada (--faixa)');
  }

  // Formato
  ok.push(`resolucao ${v.width}x${v.height}, ${v.avg_frame_rate} fps`);

  // Audio: LUFS e true peak
  const a = medirAudio(video);
  if (a.lufs === null) falhas.push('audio nao medido (sem faixa de audio?)');
  else if (Math.abs(a.lufs - LUFS_ALVO) > LUFS_TOL) falhas.push(`LUFS ${a.lufs} fora de -14 +-1`);
  else ok.push(`LUFS ${a.lufs}`);
  if (a.truePeak !== null) {
    if (a.truePeak > TRUE_PEAK_MAX) falhas.push(`true peak ${a.truePeak} dBTP acima de -2`);
    else ok.push(`true peak ${a.truePeak} dBTP`);
  }

  // Texto: frases proibidas e card final
  if (!srt) {
    falhas.push('legenda/transcricao nao informada (--srt): frases e card nao conferidos');
  } else {
    const texto = lerSrt(srt);
    for (const f of FRASES_PROIBIDAS) {
      const m = f.re.exec(texto);
      if (m) falhas.push(`frase proibida: ${f.motivo} ("${m[0]}")`);
    }
    // Ordem 53A (01/01/2027): o endereco e exigido na TELA (cartao final), nao na legenda/fala.
    if (process.argv.includes('--endereco-na-tela')) {
      if (texto.includes(URL_PORTAL)) falhas.push(`endereco ${URL_PORTAL} falado na legenda (deve ficar so na tela)`);
      else ok.push('endereco fora da legenda (conferir na tela: quadro do cartao)');
    } else if (!texto.includes(URL_PORTAL)) falhas.push(`card sem ${URL_PORTAL} na legenda/fala`);
    else ok.push('endereco do Portal presente na legenda/fala');
    // Ordem 52 (01/01/2027): a fala termina antes do fim do video; corte = reprovar (vale para todos os videos).
    const fimFala = lerFimSrt(srt);
    if (fimFala > dur - 0.2) falhas.push(`fala sem folga no fim: termina em ${fimFala.toFixed(2)} s e o video tem ${dur.toFixed(2)} s (possivel corte)`);
    else ok.push(`fala termina em ${fimFala.toFixed(2)} s, antes do fim do video (${dur.toFixed(2)} s)`);
  }

  const status = falhas.length ? 'REPROVADO' : 'APROVADO TECNICO';
  const linhas = [
    `# Conferencia: ${path.basename(video)}`,
    '',
    `Resultado: **${status}**`,
    '',
    '## Falhas',
    ...(falhas.length ? falhas.map((f) => `- ${f}`) : ['- nenhuma']),
    '',
    '## Conferido',
    ...ok.map((o) => `- ${o}`),
    '',
    'Escopo: duracao, audio, frases proibidas e card. Folha de contato: --folha <png> (com --original, original em cima e video em baixo).',
    'Aprovacao do chat e do Dr. continuam obrigatorias (PADRAO-QUALIDADE.md, Fluxo).',
  ];
  if (folha) gerarFolha(video, original, folha);
  const texto = linhas.join('\n');
  console.log(texto);
  if (relatorio) fs.writeFileSync(relatorio, texto + '\n', 'utf8');
  process.exit(falhas.length ? 1 : 0);
}

main();
