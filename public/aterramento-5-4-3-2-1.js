// Aterramento 5-4-3-2-1: roda só no aparelho. Não envia, não guarda e não registra nada.
(function () {
  var passos = Array.prototype.slice.call(document.querySelectorAll('[data-passo]'));
  var prog = document.getElementById('progresso');
  var proximo = document.getElementById('proximo');
  var recomecar = document.getElementById('recomecar');
  if (!passos.length || !proximo) return;
  var atual = 0;
  function mostrar(i) {
    passos.forEach(function (p, k) {
      p.hidden = k !== i;
      p.classList.remove('passo--entra');
    });
    var visivel = passos[i];
    void visivel.offsetWidth;
    visivel.classList.add('passo--entra');
    prog.textContent = 'Passo ' + (i + 1) + ' de ' + passos.length;
  }
  proximo.addEventListener('click', function () {
    if (atual < passos.length - 1) {
      atual += 1;
      mostrar(atual);
      if (atual === passos.length - 1) proximo.hidden = true;
    }
    if (atual === passos.length - 1) {
      prog.textContent = 'Fim do exercício. Respire fundo mais uma vez e perceba como está agora.';
      recomecar.hidden = false;
      proximo.hidden = true;
      recomecar.focus();
    }
  });
  recomecar.addEventListener('click', function () {
    atual = 0;
    mostrar(0);
    proximo.hidden = false;
    recomecar.hidden = true;
    proximo.focus();
  });
})();
