/* Bolso em Dia — verificação do armazenamento do navegador.
 * Mostra um alerta quando os lançamentos não serão mantidos e pede ao navegador
 * que não apague os dados do site (armazenamento persistente). */
(function () {
  'use strict';
  const ENDERECO_OFICIAL = 'https://gldrlls.github.io/bolso-em-dia/';

  /** Testa se o localStorage grava e lê de verdade (falha em modos restritos). */
  function disponivel() {
    try {
      const k = '__bolsoEmDia_teste__';
      localStorage.setItem(k, '1');
      const ok = localStorage.getItem(k) === '1';
      localStorage.removeItem(k);
      return ok;
    } catch (e) {
      return false;
    }
  }

  /** Página aberta dentro de outra (iframe): o navegador pode descartar os dados. */
  function embutido() {
    try { return window.self !== window.top; } catch (e) { return true; }
  }

  function mostrarAlerta(mensagem, comLink) {
    const main = document.getElementById('conteudo');
    if (!main || document.getElementById('alerta-armazenamento')) return;
    const caixa = document.createElement('div');
    caixa.id = 'alerta-armazenamento';
    caixa.className = 'alerta';
    caixa.setAttribute('role', 'alert');
    const titulo = document.createElement('strong');
    titulo.textContent = 'Atenção: seus lançamentos podem não ficar salvos. ';
    caixa.appendChild(titulo);
    caixa.appendChild(document.createTextNode(mensagem));
    if (comLink) {
      caixa.appendChild(document.createTextNode(' '));
      const a = document.createElement('a');
      a.href = ENDERECO_OFICIAL;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Abrir o endereço oficial';
      caixa.appendChild(a);
    }
    main.insertBefore(caixa, main.firstChild);
  }

  function verificar() {
    if (!disponivel()) {
      mostrarAlerta('Este navegador não está gravando dados, então tudo será perdido ao fechar a página. ' +
        'Abra o Bolso em Dia direto no Safari ou no Chrome, fora de aplicativos como o WhatsApp, e evite o modo anônimo.', true);
    } else if (embutido()) {
      mostrarAlerta('Você está usando o Bolso em Dia dentro de outra página, e o navegador pode apagar seus lançamentos. ' +
        'Para usar no dia a dia, abra o endereço oficial.', true);
    }
    // Pede ao navegador para não apagar os dados do site por falta de espaço ou inatividade
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      navigator.storage.persist().catch(() => {});
    }
  }

  window.Armazenamento = { disponivel, embutido, verificar, ENDERECO_OFICIAL };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', verificar);
  else verificar();
})();
