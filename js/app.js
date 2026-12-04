/* Bolso em Dia — interface, eventos e persistência em localStorage. */
(function () {
  'use strict';
  const C = window.Calculos;
  const CHAVE = 'bolsoEmDia.lancamentos.v1';
  const $ = (id) => document.getElementById(id);

  // ---------- Persistência ----------
  function carregar() {
    try {
      const dados = JSON.parse(localStorage.getItem(CHAVE) || '[]');
      return Array.isArray(dados) ? dados : [];
    } catch (e) {
      return [];
    }
  }
  function salvar() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(lancamentos));
      return true;
    } catch (e) {
      avisar('Não foi possível salvar neste navegador (armazenamento indisponível).');
      return false;
    }
  }

  let lancamentos = carregar();

  // ---------- Utilidades ----------
  // Data local (toISOString usaria UTC e mudaria o dia após as 21h no Brasil)
  const hoje = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const gerarId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const tipoSelecionado = () => document.querySelector('input[name="tipo"]:checked').value;
  function formatarData(iso) { const [a, m, d] = iso.split('-'); return `${d}/${m}/${a}`; }
  function centavosParaCampo(c) { return (c / 100).toFixed(2).replace('.', ','); }
  function el(tag, attrs, texto) {
    const e = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
    if (texto !== undefined) e.textContent = texto; // textContent evita injeção de HTML
    return e;
  }
  let temporizador;
  function avisar(texto) {
    $('mensagem').textContent = texto;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => { $('mensagem').textContent = ''; }, 3500);
  }

  // ---------- Visual de cada categoria (ícone de linha + cores) ----------
  // cor: base da barra · claro: início do degradê · tinta: cor do ícone (contraste sobre o selo)
  const VISUAL = {
    'Alimentação': { cor: '#E07A2F', claro: '#F6B26B', tinta: '#B4560F',
      icone: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L21 7H6"/>' },
    'Moradia': { cor: '#3B6FB6', claro: '#7FA8E0', tinta: '#2A5490',
      icone: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-5h4v5"/>' },
    'Transporte': { cor: '#8E5CC9', claro: '#C2A2EC', tinta: '#6B3DA8',
      icone: '<rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16M7 17v3M17 17v3"/><path d="M8 14h.01M16 14h.01"/>' },
    'Saúde': { cor: '#D64563', claro: '#F08AA0', tinta: '#AE2A48',
      icone: '<path d="M20.8 8.6a5 5 0 0 0-8.8-3.2A5 5 0 0 0 3.2 8.6c0 5.4 8.8 11.4 8.8 11.4s8.8-6 8.8-11.4z"/><path d="M7 12h2.5l1.5-3 2 6 1.5-3H17"/>' },
    'Lazer': { cor: '#D99A00', claro: '#F5CE55', tinta: '#9A6B00',
      icone: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2z"/><path d="M14 6v2M14 11v2M14 16v2"/>' },
    'Salário': { cor: '#2E9D5B', claro: '#7FD39B', tinta: '#1D7642',
      icone: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>' },
    'Renda extra': { cor: '#16989A', claro: '#6ED3D0', tinta: '#0D7173',
      icone: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>' },
    'Outros': { cor: '#7C8B84', claro: '#B5C2BC', tinta: '#56645D',
      icone: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>' }
  };
  const visualDe = (c) => VISUAL[c] || VISUAL.Outros;
  /** Selo arredondado com o ícone da categoria (SVG fixo, definido acima: não vem do usuário). */
  function selo(categoria, classeExtra) {
    const v = visualDe(categoria);
    const s = el('span', { class: 'selo' + (classeExtra ? ' ' + classeExtra : ''), 'aria-hidden': 'true' });
    s.style.color = v.tinta;
    s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">${v.icone}</svg>`;
    return s;
  }

  // ---------- Selects de categoria ----------
  function preencherCategoriasForm(selecionada) {
    const sel = $('categoria');
    sel.innerHTML = '';
    sel.appendChild(el('option', { value: '' }, 'Selecione...'));
    C.CATEGORIAS[tipoSelecionado()].forEach(c => sel.appendChild(el('option', { value: c }, c)));
    if (selecionada) sel.value = selecionada;
  }
  function preencherCategoriasFiltro() {
    const sel = $('filtro-categoria');
    const todas = [...new Set([...C.CATEGORIAS.despesa, ...C.CATEGORIAS.receita])];
    todas.forEach(c => sel.appendChild(el('option', { value: c }, c)));
  }

  // ---------- Renderização ----------
  function render() {
    const mes = $('filtro-mes').value;
    const cat = $('filtro-categoria').value;
    const doMes = C.filtrar(lancamentos, mes, '');
    const visiveis = C.filtrar(lancamentos, mes, cat);

    // Resumo considera o mês inteiro (o filtro de categoria só afeta a lista)
    const r = C.resumo(doMes);
    $('total-receitas').textContent = C.formatarMoeda(r.receitas);
    $('total-despesas').textContent = C.formatarMoeda(r.despesas);
    $('saldo').textContent = C.formatarMoeda(r.saldo);
    $('saldo').classList.toggle('negativo', r.saldo < 0);

    // Despesas por categoria
    const porCat = C.despesasPorCategoria(doMes);
    const ul = $('lista-categorias');
    ul.innerHTML = '';
    porCat.forEach(item => {
      const li = el('li', { class: 'barras__item' });
      const topo = el('div', { class: 'barras__topo' });
      const nome = el('span', { class: 'barras__nome' });
      nome.appendChild(selo(item.categoria));
      nome.appendChild(document.createTextNode(item.categoria));
      topo.appendChild(nome);
      topo.appendChild(el('span', {}, `${C.formatarMoeda(item.valor)} · ${String(item.percentual).replace('.', ',')}%`));
      const trilho = el('div', { class: 'barras__trilho', role: 'presentation' });
      const barra = el('div', { class: 'barras__barra' });
      barra.style.width = item.percentual + '%';
      const v = visualDe(item.categoria);
      barra.style.background = `linear-gradient(90deg, ${v.claro}, ${v.cor})`;
      trilho.appendChild(barra);
      li.append(topo, trilho);
      ul.appendChild(li);
    });
    $('sem-despesas').hidden = porCat.length > 0;

    // Lista de lançamentos
    const lista = $('lista-lancamentos');
    lista.innerHTML = '';
    visiveis.forEach(l => {
      const li = el('li', { class: `lista__item lista__item--${l.tipo}`, 'data-id': l.id });
      const info = el('div', { class: 'lista__info' });
      info.appendChild(el('strong', { class: 'lista__desc' }, l.descricao));
      info.appendChild(el('span', { class: 'lista__meta' }, `${formatarData(l.data)} · ${l.categoria}`));
      const valor = el('span', { class: 'lista__valor' }, (l.tipo === 'despesa' ? '− ' : '+ ') + C.formatarMoeda(l.valor));
      const acoes = el('div', { class: 'lista__acoes' });
      const bEditar = el('button', { type: 'button', class: 'botao botao--pequeno', 'data-acao': 'editar', 'aria-label': `Editar ${l.descricao}` }, 'Editar');
      const bExcluir = el('button', { type: 'button', class: 'botao botao--pequeno botao--perigo', 'data-acao': 'excluir', 'aria-label': `Excluir ${l.descricao}` }, 'Excluir');
      acoes.append(bEditar, bExcluir);
      li.append(selo(l.categoria, 'selo--grande'), info, valor, acoes);
      lista.appendChild(li);
    });
    $('sem-lancamentos').hidden = visiveis.length > 0;
    $('contador').textContent = visiveis.length ? `(${visiveis.length})` : '';
  }

  // ---------- Formulário ----------
  function lerFormulario() {
    return {
      tipo: tipoSelecionado(),
      descricao: $('descricao').value.trim(),
      valor: C.paraCentavos($('valor').value),
      data: $('data').value,
      categoria: $('categoria').value
    };
  }
  function limparFormulario() {
    $('form-lancamento').reset();
    $('id-edicao').value = '';
    $('data').value = hoje();
    preencherCategoriasForm();
    $('erros').textContent = '';
    $('btn-salvar').textContent = 'Adicionar';
    $('btn-cancelar').hidden = true;
    $('t-form').textContent = 'Novo Lançamento';
  }
  function mostrarErros(erros) {
    const box = $('erros');
    box.innerHTML = '';
    if (!erros.length) return;
    const ul = el('ul');
    erros.forEach(e => ul.appendChild(el('li', {}, e)));
    box.appendChild(ul);
  }

  $('form-lancamento').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const dados = lerFormulario();
    const erros = C.validar(dados);
    mostrarErros(erros);
    if (erros.length) return;

    const idEdicao = $('id-edicao').value;
    if (idEdicao) {
      const i = lancamentos.findIndex(l => l.id === idEdicao);
      if (i >= 0) lancamentos[i] = { ...lancamentos[i], ...dados };
      avisar('Lançamento atualizado.');
    } else {
      lancamentos.push({ id: gerarId(), criadoEm: Date.now(), ...dados });
      avisar('Lançamento adicionado.');
    }
    salvar();
    // Mostra o mês do lançamento salvo, para o usuário ver o resultado
    $('filtro-mes').value = C.mesDe(dados.data);
    limparFormulario();
    render();
  });

  $('btn-cancelar').addEventListener('click', limparFormulario);
  document.querySelectorAll('input[name="tipo"]').forEach(r => r.addEventListener('change', () => preencherCategoriasForm()));

  // ---------- Editar / excluir ----------
  $('lista-lancamentos').addEventListener('click', (ev) => {
    const botao = ev.target.closest('button[data-acao]');
    if (!botao) return;
    const id = botao.closest('li').dataset.id;
    const l = lancamentos.find(x => x.id === id);
    if (!l) return;

    if (botao.dataset.acao === 'editar') {
      $('id-edicao').value = l.id;
      document.querySelector(`input[name="tipo"][value="${l.tipo}"]`).checked = true;
      preencherCategoriasForm(l.categoria);
      $('descricao').value = l.descricao;
      $('valor').value = centavosParaCampo(l.valor);
      $('data').value = l.data;
      $('btn-salvar').textContent = 'Salvar Alterações';
      $('btn-cancelar').hidden = false;
      $('t-form').textContent = 'Editar Lançamento';
      $('descricao').focus();
      $('form-lancamento').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (botao.dataset.acao === 'excluir') {
      confirmar(`Excluir "${l.descricao}"?`, 'Excluir').then((ok) => {
        if (!ok) return;
        lancamentos = lancamentos.filter(x => x.id !== id);
        salvar();
        if ($('id-edicao').value === id) limparFormulario();
        avisar('Lançamento excluído.');
        render();
      });
    }
  });

  // ---------- Filtros ----------
  $('filtro-mes').addEventListener('change', render);
  $('filtro-categoria').addEventListener('change', render);

  // ---------- Início ----------
  preencherCategoriasFiltro();
  $('filtro-mes').value = hoje().slice(0, 7);
  limparFormulario();
  render();
})();
