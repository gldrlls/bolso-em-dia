/*
 * Bolso em Dia — regras de negócio puras (sem acesso à tela nem ao localStorage).
 * Valores monetários são guardados em CENTAVOS (inteiros) para evitar erros
 * de arredondamento do ponto flutuante (ex.: 0.1 + 0.2 !== 0.3).
 */
(function (global) {
  'use strict';

  const CATEGORIAS = {
    receita: ['Salário', 'Renda extra', 'Outros'],
    despesa: ['Alimentação', 'Moradia', 'Transporte', 'Saúde', 'Lazer', 'Outros']
  };

  /** Converte texto digitado ("1.234,56", "1234.56", "80") em centavos. Retorna NaN se inválido. */
  function paraCentavos(texto) {
    if (typeof texto === 'number') return Math.round(texto * 100);
    let s = String(texto || '').trim().replace(/\s|R\$/g, '');
    if (!s) return NaN;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
    return Math.round(parseFloat(s) * 100);
  }

  /** Formata centavos como moeda brasileira: 123456 -> "R$ 1.234,56" */
  function formatarMoeda(centavos) {
    const negativo = centavos < 0;
    const abs = Math.abs(centavos);
    const reais = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const cent = String(abs % 100).padStart(2, '0');
    return (negativo ? '-' : '') + 'R$ ' + reais + ',' + cent;
  }

  /** Valida um lançamento. Retorna lista de mensagens de erro (vazia = válido). */
  function validar(l) {
    const erros = [];
    if (l.tipo !== 'receita' && l.tipo !== 'despesa') erros.push('Escolha se é receita ou despesa.');
    if (!l.descricao || !String(l.descricao).trim()) erros.push('Informe uma descrição.');
    if (String(l.descricao || '').length > 60) erros.push('A descrição deve ter no máximo 60 caracteres.');
    if (!Number.isInteger(l.valor) || l.valor <= 0) erros.push('Informe um valor maior que zero.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(l.data || '')) erros.push('Informe uma data válida.');
    const cats = CATEGORIAS[l.tipo] || [];
    if (!cats.includes(l.categoria)) erros.push('Escolha uma categoria.');
    return erros;
  }

  /** "2026-11-05" -> "2026-11" */
  function mesDe(data) { return String(data).slice(0, 7); }

  /** Filtra por mês (AAAA-MM) e categoria ("" = todas). Ordena da data mais recente para a mais antiga. */
  function filtrar(lancamentos, mes, categoria) {
    return lancamentos
      .filter(l => (!mes || mesDe(l.data) === mes) && (!categoria || l.categoria === categoria))
      .sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm - a.criadoEm);
  }

  /** Totais do conjunto informado. Saldo = receitas − despesas registradas. */
  function resumo(lancamentos) {
    let receitas = 0, despesas = 0;
    for (const l of lancamentos) {
      if (l.tipo === 'receita') receitas += l.valor; else despesas += l.valor;
    }
    return { receitas, despesas, saldo: receitas - despesas, quantidade: lancamentos.length };
  }

  /** Despesas agrupadas por categoria, da maior para a menor, com percentual sobre o total de despesas. */
  function despesasPorCategoria(lancamentos) {
    const mapa = {};
    let total = 0;
    for (const l of lancamentos) {
      if (l.tipo !== 'despesa') continue;
      mapa[l.categoria] = (mapa[l.categoria] || 0) + l.valor;
      total += l.valor;
    }
    return Object.entries(mapa)
      .map(([categoria, valor]) => ({ categoria, valor, percentual: total ? Math.round((valor / total) * 1000) / 10 : 0 }))
      .sort((a, b) => b.valor - a.valor);
  }

  const api = { CATEGORIAS, paraCentavos, formatarMoeda, validar, mesDe, filtrar, resumo, despesasPorCategoria };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.Calculos = api;
})(typeof window !== 'undefined' ? window : globalThis);
