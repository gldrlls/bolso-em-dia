"""Testes de ponta a ponta no navegador (Playwright + Chromium).
Cobrem as 3 tarefas do plano de validação em computador e celular, a página Como Usar,
o backup (exportar e importar) e os alertas de armazenamento.
Executar: python3 testes/tarefas_e2e.py  (gera capturas em testes/capturas/)"""
import pathlib, sys
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parent.parent
URL = (RAIZ / "index.html").as_uri()
CAP = RAIZ / "testes" / "capturas"
CAP.mkdir(exist_ok=True)
resultados = []

def checar(nome, cond, detalhe=""):
    resultados.append((nome, bool(cond), detalhe))
    print(("OK   " if cond else "FALHA") + f" {nome} {detalhe}")

def lancar(p, tipo, desc, valor, data, cat):
    p.check(f'input[name="tipo"][value="{tipo}"]')
    p.fill("#descricao", desc)
    p.fill("#valor", valor)
    p.fill("#data", data)
    p.select_option("#categoria", cat)
    p.click("#btn-salvar")

def rodar(navegador, perfil, viewport, mobile):
    ctx = navegador.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile, locale="pt-BR")
    p = ctx.new_page()
    erros_js = []
    p.on("pageerror", lambda e: erros_js.append(str(e)))
    p.on("dialog", lambda d: (erros_js.append("caixa nativa do navegador"), d.dismiss()))
    p.goto(URL)

    # Base fictícia (exemplo do seminário)
    lancar(p, "receita", "Salário", "2000", "2026-11-05", "Salário")
    lancar(p, "despesa", "Aluguel", "800", "2026-11-06", "Moradia")
    lancar(p, "despesa", "Ônibus", "200", "2026-11-12", "Transporte")

    # Tarefa 1 — cadastrar uma despesa
    lancar(p, "despesa", "Mercado", "400", "2026-11-10", "Alimentação")
    checar(f"[{perfil}] T1 cadastrar despesa", p.locator(".lista__item", has_text="Mercado").count() == 1)

    # Validação: envio vazio deve exibir erros e não salvar
    antes = p.locator(".lista__item").count()
    p.click("#btn-salvar")
    checar(f"[{perfil}] validação de campos obrigatórios",
           p.locator("#erros li").count() >= 3 and p.locator(".lista__item").count() == antes)
    p.click("#btn-cancelar") if p.is_visible("#btn-cancelar") else None
    p.fill("#descricao", ""); p.locator("#erros").evaluate("e => e.textContent = ''")

    # Tarefa 2 — corrigir um lançamento (Mercado 400 -> 450)
    p.locator(".lista__item", has_text="Mercado").get_by_role("button", name="Editar Mercado").click()
    p.fill("#valor", "450")
    p.click("#btn-salvar")
    item = p.locator(".lista__item", has_text="Mercado")
    checar(f"[{perfil}] T2 corrigir lançamento", "450,00" in item.inner_text() and p.locator(".lista__item").count() == 4)

    # Tarefa 3 — consultar o saldo mensal
    p.fill("#filtro-mes", "2026-11"); p.dispatch_event("#filtro-mes", "change")
    r, d, s = (p.inner_text(x) for x in ("#total-receitas", "#total-despesas", "#saldo"))
    checar(f"[{perfil}] T3 consultar saldo", (r, d, s) == ("R$ 2.000,00", "R$ 1.450,00", "R$ 550,00"), f"({r} | {d} | {s})")
    p.screenshot(path=str(CAP / f"{perfil}_resumo.png"), full_page=True)

    # Persistência: recarregar a página mantém os dados
    p.reload()
    p.fill("#filtro-mes", "2026-11"); p.dispatch_event("#filtro-mes", "change")
    checar(f"[{perfil}] persistência após recarregar", p.locator(".lista__item").count() == 4)

    # Filtro por categoria
    p.select_option("#filtro-categoria", "Moradia")
    checar(f"[{perfil}] filtro por categoria", p.locator(".lista__item").count() == 1)
    p.select_option("#filtro-categoria", "")

    # Exclusão
    p.locator(".lista__item", has_text="Ônibus").get_by_role("button", name="Excluir Ônibus").click()
    # cancelar não exclui
    p.click('#dialogo-confirmar button[value="nao"]')
    checar(f"[{perfil}] cancelar exclusão mantém o lançamento", p.locator(".lista__item", has_text="Ônibus").count() == 1)
    p.locator(".lista__item", has_text="Ônibus").get_by_role("button", name="Excluir Ônibus").click()
    p.click('#dialogo-confirmar button[value="sim"]')
    checar(f"[{perfil}] excluir lançamento", p.locator(".lista__item").count() == 3 and p.inner_text("#saldo") == "R$ 750,00")

    # Sem rolagem horizontal (adaptação à tela)
    # Nenhum elemento pode ultrapassar a largura da tela
    larg = p.evaluate("""() => { const w = document.documentElement.clientWidth;
        return [...document.querySelectorAll('body *')].every(e => e.getBoundingClientRect().right <= w + 1); }""")
    checar(f"[{perfil}] sem rolagem horizontal", larg)
    checar(f"[{perfil}] sem erros de JavaScript", not erros_js, str(erros_js) if erros_js else "")
    ctx.close()


def guia_exemplo(navegador, perfil, viewport, mobile):
    ctx = navegador.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile, locale="pt-BR")
    p = ctx.new_page(); erros_js = []
    p.on("pageerror", lambda e: erros_js.append(str(e))); p.on("dialog", lambda d: (erros_js.append("caixa nativa do navegador"), d.dismiss()))
    p.goto((RAIZ / "guia.html").as_uri())
    checar(f"[guia {perfil}] botões de limpeza desativados sem dados", p.is_disabled("#btn-limpar-exemplo") and p.is_disabled("#btn-apagar-tudo"))
    p.click("#btn-carregar-exemplo"); p.wait_for_url("**/index.html")
    checar(f"[guia {perfil}] exemplo carregado e aberto no sistema", p.locator(".lista__item").count() == 9, f"({p.locator('.lista__item').count()} itens)")
    checar(f"[guia {perfil}] resumo do exemplo", p.inner_text("#saldo") == "R$ 936,20", f"({p.inner_text('#saldo')})")
    # um lançamento do usuário + limpar exemplo mantém o do usuário
    lancar(p, "despesa", "Academia", "100", p.input_value("#data"), "Saúde")
    p.goto((RAIZ / "guia.html").as_uri()); p.click("#btn-limpar-exemplo")
    p.goto((RAIZ / "index.html").as_uri())
    checar(f"[guia {perfil}] limpar exemplo preserva dados do usuário", p.locator(".lista__item").count() == 1 and p.locator(".lista__item", has_text="Academia").count() == 1)
    p.goto((RAIZ / "guia.html").as_uri()); p.click("#btn-apagar-tudo"); p.click('#dialogo-confirmar button[value="sim"]')
    p.goto((RAIZ / "index.html").as_uri())
    checar(f"[guia {perfil}] apagar todos os dados", p.locator(".lista__item").count() == 0)
    checar(f"[guia {perfil}] sem erros de JavaScript", not erros_js, str(erros_js) if erros_js else "")
    ctx.close()

def backup_e_alertas(navegador, perfil, viewport, mobile):
    import json, tempfile, os
    ctx = navegador.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile, locale="pt-BR", accept_downloads=True)
    p = ctx.new_page(); erros_js = []
    p.on("pageerror", lambda e: erros_js.append(str(e))); p.on("dialog", lambda d: (erros_js.append("caixa nativa do navegador"), d.dismiss()))
    p.goto((RAIZ / "index.html").as_uri())
    checar(f"[dados {perfil}] sem alerta quando o navegador salva", p.locator("#alerta-armazenamento").count() == 0)
    lancar(p, "receita", "Salário", "1500", "2026-11-05", "Salário")
    lancar(p, "despesa", "Mercado", "300,50", "2026-11-08", "Alimentação")
    p.goto((RAIZ / "guia.html").as_uri())
    with p.expect_download() as d:
        p.click("#btn-exportar")
    caminho = os.path.join(tempfile.mkdtemp(), "backup.json"); d.value.save_as(caminho)
    dados = json.load(open(caminho))
    checar(f"[dados {perfil}] exportar backup gera arquivo com os lançamentos", dados.get("app") == "Bolso em Dia" and len(dados["lancamentos"]) == 2)
    p.click("#btn-apagar-tudo"); p.click('#dialogo-confirmar button[value="sim"]')
    p.set_input_files("#arquivo-backup", caminho); p.wait_for_timeout(300)
    checar(f"[dados {perfil}] importar backup restaura os lançamentos", "2 lançamento(s) importado(s)" in p.inner_text("#status-dados"), f"({p.inner_text('#status-dados')})")
    p.set_input_files("#arquivo-backup", caminho); p.wait_for_timeout(300)
    checar(f"[dados {perfil}] importar de novo não duplica", "0 lançamento(s) importado(s), 2 já existia(m)" in p.inner_text("#status-dados"))
    ruim = os.path.join(os.path.dirname(caminho), "ruim.json"); open(ruim, "w").write("isso não é json")
    p.set_input_files("#arquivo-backup", ruim); p.wait_for_timeout(300)
    checar(f"[dados {perfil}] arquivo inválido é recusado", "não é um backup" in p.inner_text("#status-dados"))
    p.goto((RAIZ / "index.html").as_uri()); p.fill("#filtro-mes", "2026-11"); p.dispatch_event("#filtro-mes", "change")
    checar(f"[dados {perfil}] sistema mostra os lançamentos restaurados", p.locator(".lista__item").count() == 2 and p.inner_text("#saldo") == "R$ 1.199,50")
    checar(f"[dados {perfil}] sem erros de JavaScript", not erros_js, str(erros_js) if erros_js else "")
    ctx.close()
    # navegador que não grava: alerta aparece
    ctx2 = navegador.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile, locale="pt-BR")
    ctx2.add_init_script("Storage.prototype.setItem = function(){ throw new Error('bloqueado'); };")
    q = ctx2.new_page(); q.goto((RAIZ / "index.html").as_uri())
    checar(f"[dados {perfil}] alerta quando o navegador não grava", q.locator("#alerta-armazenamento").count() == 1)
    ctx2.close()
    # página embutida em outra (iframe de outro site): alerta aparece
    moldura = RAIZ / "testes" / "_moldura_teste.html"
    moldura.write_text('<!doctype html><iframe src="../index.html" width="800" height="600"></iframe>', encoding="utf-8")
    ctx3 = navegador.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile, locale="pt-BR"); r = ctx3.new_page()
    try:
        r.goto(moldura.as_uri(), timeout=15000)
        alerta = r.frame_locator("iframe").locator("#alerta-armazenamento")
        alerta.wait_for(timeout=8000)
        checar(f"[dados {perfil}] alerta quando o site está embutido em outra página", alerta.count() == 1)
    finally:
        ctx3.close(); moldura.unlink(missing_ok=True)

with sync_playwright() as pw:
    nav = pw.chromium.launch()
    rodar(nav, "computador", {"width": 1366, "height": 768}, False)
    rodar(nav, "celular", {"width": 390, "height": 844}, True)
    for perfil, vp, mob in [("computador", {"width": 1366, "height": 900}, False), ("celular", {"width": 390, "height": 844}, True)]:
        guia_exemplo(nav, perfil, vp, mob)
        backup_e_alertas(nav, perfil, vp, mob)
    nav.close()

ok = sum(1 for _, c, _ in resultados if c)
print(f"\n{ok}/{len(resultados)} verificações aprovadas")
sys.exit(0 if ok == len(resultados) else 1)
