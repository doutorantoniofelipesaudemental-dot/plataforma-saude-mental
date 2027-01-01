// Onde buscar ajuda: roda só no aparelho. Não envia, não guarda e não registra respostas.
(function () {
  var form = document.getElementById('ajuda-form');
  var saida = document.getElementById('ajuda-resultado');
  if (!form || !saida) return;
  var texto = {
    sim192: '<p><strong>Agora: ligue SAMU 192 ou vá ao pronto atendimento.</strong> Para dor forte no peito ou falta de ar intensa, descarte o infarto primeiro. Não espere.</p>',
    crise: '<p><strong>Agora: ligue CVV 188 (24 h, gratuito) ou SAMU 192, ou vá ao Pronto Atendimento Psiquiátrico (onde houver), à UPA ou ao pronto-socorro mais próximo.</strong> Se houver risco para alguém, não fique sozinho com a pessoa.</p>',
    repete: '<p>Procure a <strong>UBS</strong> da sua região. Ela pode encaminhar ao <strong>CAPS</strong> quando for preciso.</p>',
    geral: '<p>Procure a <strong>UBS</strong> da sua região para conversar sobre o que está sentindo. Se piorar, ou se surgir risco, ligue CVV 188 ou SAMU 192.</p>'
  };
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var r = function (n) { var el = form.querySelector('input[name="' + n + '"]:checked'); return el ? el.value : 'nao'; };
    var html;
    if (r('fisico') === 'sim') html = texto.sim192;
    else if (r('crise') === 'sim') html = texto.crise;
    else if (r('repete') === 'sim') html = texto.repete;
    else html = texto.geral;
    saida.innerHTML = html + '<p class="apoio" style="font-size:.9rem;">Orientação geral: não é diagnóstico. Respeitam-se sempre os protocolos do hospital, do Pronto Atendimento e da rede de saúde local.</p>';
    saida.hidden = false;
    saida.focus();
  });
})();
