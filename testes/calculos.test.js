// Testes unitários das regras de cálculo — executar com: node --test testes/calculos.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/calculos.js');

const L = (tipo, valorReais, data, categoria, descricao = 'x') =>
  ({ id: Math.random().toString(), criadoEm: 0, tipo, descricao, valor: C.paraCentavos(valorReais), data, categoria });

// Mesmo exemplo fictício apresentado no seminário
const exemploSeminario = [
  L('receita', '2000', '2026-11-05', 'Salário', 'Salário'),
  L('despesa', '800', '2026-11-06', 'Moradia', 'Aluguel'),
  L('despesa', '400', '2026-11-10', 'Alimentação', 'Mercado'),
  L('despesa', '200', '2026-11-12', 'Transporte', 'Ônibus')
];

test('T01 - resumo do exemplo do seminário (R$ 2.000 / R$ 1.400 / R$ 600)', () => {
  const r = C.resumo(exemploSeminario);
  assert.equal(r.receitas, 200000);
  assert.equal(r.despesas, 140000);
  assert.equal(r.saldo, 60000);
});

test('T02 - centavos sem erro de ponto flutuante (0,10 + 0,20 = 0,30)', () => {
  const r = C.resumo([L('despesa', '0,10', '2026-11-01', 'Outros'), L('despesa', '0,20', '2026-11-01', 'Outros')]);
  assert.equal(r.despesas, 30);
  assert.equal(C.formatarMoeda(r.despesas), 'R$ 0,30');
});

test('T03 - saldo negativo quando despesas superam receitas', () => {
  const r = C.resumo([L('receita', '500', '2026-11-01', 'Salário'), L('despesa', '750,50', '2026-11-02', 'Moradia')]);
  assert.equal(r.saldo, -25050);
  assert.equal(C.formatarMoeda(r.saldo), '-R$ 250,50');
});

test('T04 - filtro por mês ignora lançamentos de outros meses', () => {
  const dados = [...exemploSeminario, L('despesa', '999', '2026-10-30', 'Lazer'), L('receita', '100', '2026-12-01', 'Outros')];
  const nov = C.filtrar(dados, '2026-11', '');
  assert.equal(nov.length, 4);
  assert.equal(C.resumo(nov).saldo, 60000);
});

test('T05 - filtro por categoria', () => {
  const r = C.filtrar(exemploSeminario, '2026-11', 'Alimentação');
  assert.equal(r.length, 1);
  assert.equal(r[0].descricao, 'Mercado');
});

test('T06 - despesas por categoria ordenadas e com percentual', () => {
  const g = C.despesasPorCategoria(exemploSeminario);
  assert.deepEqual(g.map(x => x.categoria), ['Moradia', 'Alimentação', 'Transporte']);
  assert.deepEqual(g.map(x => x.percentual), [57.1, 28.6, 14.3]);
});

test('T07 - conversão de valores digitados em formatos brasileiros', () => {
  assert.equal(C.paraCentavos('1.234,56'), 123456);
  assert.equal(C.paraCentavos('80'), 8000);
  assert.equal(C.paraCentavos('80,5'), 8050);
  assert.equal(C.paraCentavos('R$ 15,90'), 1590);
  assert.ok(Number.isNaN(C.paraCentavos('abc')));
  assert.ok(Number.isNaN(C.paraCentavos('')));
  assert.ok(Number.isNaN(C.paraCentavos('-10')));
});

test('T08 - validação rejeita campos vazios, valor zero e categoria incompatível', () => {
  assert.equal(C.validar(L('despesa', '10', '2026-11-01', 'Moradia')).length, 0);
  assert.ok(C.validar({ tipo: 'despesa', descricao: '', valor: 1000, data: '2026-11-01', categoria: 'Moradia' }).length > 0);
  assert.ok(C.validar({ tipo: 'despesa', descricao: 'x', valor: 0, data: '2026-11-01', categoria: 'Moradia' }).length > 0);
  assert.ok(C.validar({ tipo: 'despesa', descricao: 'x', valor: 1000, data: '', categoria: 'Moradia' }).length > 0);
  assert.ok(C.validar({ tipo: 'receita', descricao: 'x', valor: 1000, data: '2026-11-01', categoria: 'Moradia' }).length > 0);
});

test('T09 - formatação de moeda com separador de milhar', () => {
  assert.equal(C.formatarMoeda(123456789), 'R$ 1.234.567,89');
  assert.equal(C.formatarMoeda(0), 'R$ 0,00');
});

test('T10 - mês sem lançamentos resulta em zeros', () => {
  const r = C.resumo(C.filtrar(exemploSeminario, '2026-01', ''));
  assert.deepEqual(r, { receitas: 0, despesas: 0, saldo: 0, quantidade: 0 });
});
