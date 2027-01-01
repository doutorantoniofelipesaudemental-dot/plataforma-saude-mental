// Diário do sono: roda só no aparelho. Não envia, não guarda e não registra nada.
(function () {
  var form = document.getElementById('sono-form');
  var saida = document.getElementById('sono-resultado');
  if (!form || !saida) return;
  function minutos(hhmm) { var p = hhmm.split(':'); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var duracoes = [], deitas = [], registros = 0, incompletos = 0;
    for (var d = 1; d <= 7; d++) {
      var de = form.querySelector('#deitar' + d).value;
      var ac = form.querySelector('#acordar' + d).value;
      if (!de && !ac) continue;
      if (!de || !ac) { incompletos++; continue; }
      registros++;
      var dur = (minutos(ac) - minutos(de) + 1440) % 1440;
      duracoes.push(dur);
      var m = minutos(de); if (m < 18 * 60) m += 1440;
      deitas.push(m);
    }
    if (!registros) {
      saida.innerHTML = '<p><strong>Preencha pelo menos um dia completo</strong>, com hora de deitar e de acordar.</p>';
      saida.hidden = false; saida.focus(); return;
    }
    var media = Math.round(duracoes.reduce(function (a, b) { return a + b; }, 0) / registros);
    var variacao = Math.max.apply(null, deitas) - Math.min.apply(null, deitas);
    var h = Math.floor(media / 60), mm = media % 60;
    var texto = '<p>Dias completos: <strong>' + registros + ' de 7</strong>. Média de sono: <strong>' + h + 'h' + (mm < 10 ? '0' : '') + mm + '</strong>.</p>';
    texto += '<p>Variação da hora de deitar entre os dias: <strong>' + variacao + ' minutos</strong>. Quanto menor, mais regular a rotina.</p>';
    if (incompletos) texto += '<p class="apoio">' + incompletos + ' dia(s) ficou(ficaram) incompleto(s) e não entraram no resumo.</p>';
    texto += '<p class="apoio">Se o padrão se repete, ou se o sono atrapalha o dia, leve este resumo para a UBS. Não é diagnóstico.</p>';
    saida.innerHTML = texto; saida.hidden = false; saida.focus();
  });
})();
