/* Bolso em Dia — janela de confirmação própria (substitui o confirm() do navegador).
 * Uso: confirmar('Excluir "Mercado"?', 'Excluir').then((ok) => { if (ok) { ... } });
 * Usa <dialog> nativo: foco preso na janela, Esc cancela, leitor de tela anuncia. */
(function () {
  'use strict';

  function criar() {
    const d = document.createElement('dialog');
    d.id = 'dialogo-confirmar';
    d.className = 'dialogo';
    d.setAttribute('aria-labelledby', 'dialogo-texto');
    d.innerHTML =
      '<p id="dialogo-texto" class="dialogo__texto"></p>' +
      '<div class="acoes dialogo__acoes">' +
      '<button type="button" class="botao" value="nao">Cancelar</button>' +
      '<button type="button" class="botao botao--perigo-cheio" value="sim"></button>' +
      '</div>';
    document.body.appendChild(d);
    return d;
  }

  window.confirmar = function (mensagem, textoConfirmar) {
    const d = document.getElementById('dialogo-confirmar') || criar();
    if (typeof d.showModal !== 'function') {
      // navegador muito antigo: recorre à caixa nativa
      return Promise.resolve(window.confirm(mensagem));
    }
    return new Promise((resolver) => {
      d.querySelector('.dialogo__texto').textContent = mensagem; // texto simples, nunca HTML
      const bSim = d.querySelector('[value="sim"]');
      const bNao = d.querySelector('[value="nao"]');
      bSim.textContent = textoConfirmar || 'Confirmar';
      const fechar = (resposta) => { d.close(); resolver(resposta); };
      bSim.onclick = () => fechar(true);
      bNao.onclick = () => fechar(false);
      d.oncancel = (ev) => { ev.preventDefault(); fechar(false); }; // tecla Esc
      d.onclick = (ev) => { if (ev.target === d) fechar(false); };  // clique fora da caixa
      d.showModal();
      bNao.focus(); // em ação destrutiva, o foco começa em "Cancelar"
    });
  };
})();
