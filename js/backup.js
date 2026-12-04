/* Bolso em Dia — exportar e importar cópia de segurança (página Como Usar). */
(function () {
  'use strict';
  const C = window.Calculos;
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
    catch (e) { return false; }
  }
  function avisar(texto, erro) {
    const s = $('status-dados');
    s.textContent = texto;
    s.classList.toggle('status--erro', !!erro);
  }
  function hojeLocal() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  const atualizar = () => { if (typeof window.atualizarBotoesGuia === 'function') window.atualizarBotoesGuia(); };

  // ---------- Exportar ----------
  $('btn-exportar').addEventListener('click', () => {
    const lista = ler();
    if (!lista.length) { avisar('Não há lançamentos para exportar.', true); return; }
    const conteudo = {
      app: 'Bolso em Dia',
      versao: 1,
      exportadoEm: new Date().toISOString(),
      lancamentos: lista
    };
    const blob = new Blob([JSON.stringify(conteudo, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bolso-em-dia-backup-${hojeLocal()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    avisar(`Backup com ${lista.length} lançamento(s) gerado. Guarde o arquivo em um lugar seguro, como o iCloud Drive ou o Google Drive.`);
  });

  // ---------- Importar ----------
  function valido(l) {
    return l && typeof l === 'object' && typeof l.id === 'string' && l.id.length > 0 &&
      typeof l.criadoEm === 'number' && C.validar(l).length === 0;
  }

  $('arquivo-backup').addEventListener('change', (ev) => {
    const arquivo = ev.target.files && ev.target.files[0];
    ev.target.value = ''; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    const leitor = new FileReader();
    leitor.onerror = () => avisar('Não foi possível ler o arquivo.', true);
    leitor.onload = () => {
      let dados;
      try { dados = JSON.parse(leitor.result); }
      catch (e) { avisar('Este arquivo não é um backup do Bolso em Dia.', true); return; }
      const recebidos = Array.isArray(dados) ? dados : (dados && Array.isArray(dados.lancamentos) ? dados.lancamentos : null);
      if (!recebidos) { avisar('Este arquivo não é um backup do Bolso em Dia.', true); return; }

      const atuais = ler();
      const ids = new Set(atuais.map(l => l.id));
      let novos = 0, repetidos = 0, invalidos = 0;
      for (const l of recebidos) {
        if (!valido(l)) { invalidos++; continue; }
        if (ids.has(l.id)) { repetidos++; continue; }
        // copia só os campos conhecidos
        atuais.push({ id: l.id, criadoEm: l.criadoEm, tipo: l.tipo, descricao: String(l.descricao).trim(),
          valor: l.valor, data: l.data, categoria: l.categoria, ...(l.exemplo ? { exemplo: true } : {}) });
        ids.add(l.id); novos++;
      }
      if (!novos && !repetidos) { avisar('Nenhum lançamento válido foi encontrado neste arquivo.', true); return; }
      if (!gravar(atuais)) { avisar('Não foi possível salvar neste navegador.', true); return; }
      const partes = [`${novos} lançamento(s) importado(s)`];
      if (repetidos) partes.push(`${repetidos} já existia(m)`);
      if (invalidos) partes.push(`${invalidos} ignorado(s) por estar(em) incompleto(s)`);
      avisar(partes.join(', ') + '.');
      atualizar();
    };
    leitor.readAsText(arquivo);
  });
})();
