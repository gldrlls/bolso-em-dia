/* Bolso em Dia — dados de exemplo e limpeza (usado na página Como Usar). */
(function () {
  'use strict';
  const CHAVE = 'bolsoEmDia.lancamentos.v1';
  const $ = (id) => document.getElementById(id);

  function ler() {
    try {
      const d = JSON.parse(localStorage.getItem(CHAVE) || '[]');
      return Array.isArray(d) ? d : [];
    } catch (e) { return []; }
  }
  function gravar(lista) {
    try { localStorage.setItem(CHAVE, JSON.stringify(lista)); return true; }
    catch (e) { avisar('Não foi possível salvar neste navegador.'); return false; }
  }
  function avisar(texto, alvo) { $(alvo || 'status-exemplo').textContent = texto; }

  // Mês atual (data local), para os exemplos aparecerem direto no resumo
  function dia(d) {
    const h = new Date();
    return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  const EXEMPLOS = [
    ['receita', 'Salário', 250000, 5, 'Salário'],
    ['receita', 'Freela de design', 30000, 20, 'Renda extra'],
    ['despesa', 'Aluguel', 90000, 6, 'Moradia'],
    ['despesa', 'Internet', 9990, 10, 'Moradia'],
    ['despesa', 'Mercado do mês', 42000, 8, 'Alimentação'],
    ['despesa', 'iFood', 18000, 12, 'Alimentação'],
    ['despesa', 'Passagens de ônibus', 15000, 3, 'Transporte'],
    ['despesa', 'Farmácia', 6590, 15, 'Saúde'],
    ['despesa', 'Cinema', 4800, 18, 'Lazer']
  ];

  function atualizarBotoes() {
    const lista = ler();
    const qtdExemplo = lista.filter(l => l.exemplo).length;
    $('btn-limpar-exemplo').disabled = qtdExemplo === 0;
    $('btn-apagar-tudo').disabled = lista.length === 0;
  }

  $('btn-carregar-exemplo').addEventListener('click', () => {
    const atuais = ler().filter(l => !l.exemplo); // evita duplicar exemplos
    const agora = Date.now();
    const novos = EXEMPLOS.map(([tipo, descricao, valor, d, categoria], i) => ({
      id: 'ex' + agora.toString(36) + i, criadoEm: agora + i, exemplo: true,
      tipo, descricao, valor, data: dia(d), categoria
    }));
    if (gravar(atuais.concat(novos))) {
      avisar('Exemplo carregado. Abrindo o sistema…');
      setTimeout(() => { window.location.href = 'index.html'; }, 600);
    }
  });

  $('btn-limpar-exemplo').addEventListener('click', () => {
    if (gravar(ler().filter(l => !l.exemplo))) avisar('Lançamentos de exemplo removidos. Os seus continuam salvos.');
    atualizarBotoes();
  });

  $('btn-apagar-tudo').addEventListener('click', () => {
    confirmar('Apagar TODOS os lançamentos deste navegador? Essa ação não pode ser desfeita.', 'Apagar Tudo').then((ok) => {
      if (!ok) return;
      if (gravar([])) avisar('Todos os lançamentos foram apagados.', 'status-dados');
      atualizarBotoes();
    });
  });

  window.atualizarBotoesGuia = atualizarBotoes; // usado pelo backup.js após importar
  atualizarBotoes();
})();
