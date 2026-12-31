// WHO-5: roda só no aparelho. Não envia, não guarda e não registra respostas.
(function () {
  var form = document.getElementById('who5-form');
  var saida = document.getElementById('who5-resultado');
  if (!form || !saida) return;
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var soma = 0, alerta = false, faltam = [];
    for (var i = 1; i <= 5; i++) {
      var el = form.querySelector('input[name="item' + i + '"]:checked');
      if (!el) { faltam.push(i); continue; }
      var v = parseInt(el.value, 10);
      soma += v;
      if (v <= 1) alerta = true;
    }
    if (faltam.length) {
      saida.innerHTML = '<p><strong>Falta responder a frase ' + faltam.join(', ') + '.</strong></p>';
      saida.hidden = false; saida.focus(); return;
    }
    var pct = soma * 4;
    var msg = (soma < 13 || alerta)
      ? '<p><strong>Seu resultado sugere que vale conversar com a UBS da sua região</strong> sobre como você tem se sentido. Esta escala não diagnostica nada: é uma pergunta para começar a conversa.</p>'
      : '<p>Nesta escala, o bem-estar recente não aparece como baixo. Ela mostra só as últimas duas semanas. Se algo pesar, fale com alguém de confiança.</p>';
    saida.innerHTML = '<p>Pontuação bruta: <strong>' + soma + ' de 25</strong>. Em porcentagem: <strong>' + pct + '%</strong>.</p>' + msg +
      '<p class="apoio" style="font-size:.9rem;">Não é diagnóstico. Em crise: CVV 188 · SAMU 192 · Pronto Atendimento Psiquiatrico (onde houver).</p>';
    saida.hidden = false; saida.focus();
  });
})();
