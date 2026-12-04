<p align="center">
  <img src="img/icone-512.png" alt="Logo do Bolso em Dia" width="96">
</p>

<h1 align="center">Bolso em Dia</h1>

<p align="center">
  Controle simples de receitas e despesas pessoais, direto no navegador.<br>
  <a href="https://gldrlls.github.io/bolso-em-dia/"><strong>Acessar o sistema »</strong></a>
</p>

![Tela principal do Bolso em Dia no computador](img/captura-computador.jpg)

## Sobre

O Bolso em Dia nasceu de uma necessidade pessoal: entender para onde vai o dinheiro ao longo do mês, principalmente nos gastos pequenos e frequentes que se acumulam sem registro. A proposta é uma ferramenta gratuita e fácil de usar, sem login e sem pedir dados bancários, que funciona no computador e no celular.

Projeto Integrador do curso de **Análise e Desenvolvimento de Sistemas** da **Unifacisa**, em Campina Grande (PB).

## Funcionalidades

- Cadastro, edição e exclusão de receitas e despesas, com descrição, valor, data e categoria
- Resumo do mês com receitas, despesas e saldo
- Despesas por categoria, com barras coloridas e percentual
- Filtros por mês e por categoria
- Página **Como Usar**, com passo a passo e perguntas frequentes
- Dados de exemplo para testar o sistema com um clique
- Exportação e importação de cópia de segurança (backup) em arquivo JSON
- Alerta quando o navegador não consegue salvar os dados
- Layout adaptado ao celular, com ícone para a tela inicial

![Telas no celular](img/captura-celular.jpg)

## Tecnologias

- **HTML, CSS e JavaScript**, sem frameworks nem bibliotecas externas
- **localStorage**, para salvar os lançamentos no próprio navegador
- **Node.js** (executor de testes nativo), para os testes dos cálculos
- **Playwright**, para os testes automatizados no navegador

## Decisões técnicas

- **Valores em centavos:** os valores são guardados como números inteiros, para evitar erros de arredondamento do ponto flutuante (em JavaScript, `0.1 + 0.2` não é exatamente `0.3`).
- **Regras separadas da interface:** os cálculos, a conversão de valores e a validação ficam em `js/calculos.js`, que não acessa a tela e pode ser testado isoladamente.
- **Acessibilidade:** campos com rótulos, foco visível, mensagens anunciadas por leitores de tela e botões com área de toque adequada, seguindo orientações da W3C.
- **Segurança:** textos digitados pelo usuário são exibidos como texto simples, nunca interpretados como HTML.

## Como executar

Não é preciso instalar nada. Baixe ou clone o repositório e abra o arquivo `index.html` no navegador.

```bash
git clone https://github.com/gldrlls/bolso-em-dia.git
```

## Testes

```bash
# Cálculos (10 casos): requer Node.js 18 ou superior
node --test testes/calculos.test.js

# Tarefas no navegador, em tamanho de computador e de celular: requer Python e Playwright
pip install playwright && playwright install chromium
python3 testes/tarefas_e2e.py
```

Os testes no navegador cobrem cadastrar, corrigir e excluir lançamentos, consultar o saldo, filtros, permanência dos dados, página Como Usar, backup e alertas de armazenamento.

## Estrutura

```
index.html              tela principal
guia.html               página Como Usar
manifest.webmanifest    dados para instalar na tela inicial do celular
css/estilo.css          estilos (visual em vidro, responsivo)
js/calculos.js          regras de cálculo, conversão de valores e validação
js/app.js               interface, eventos e gravação dos lançamentos
js/armazenamento.js     verificação do armazenamento e alerta
js/backup.js            exportação e importação de backup
js/exemplo.js           dados de exemplo e limpeza
js/dialogo.js           janela de confirmação
img/                    logo, ícones e capturas de tela
testes/                 testes automatizados
```

## Privacidade

Os lançamentos ficam salvos apenas no navegador e no aparelho de quem usa. Nada é enviado para servidores, e o sistema não pede dados bancários. Para não perder os dados ao trocar de aparelho ou limpar o navegador, use **Exportar Backup** na página Como Usar.

## Autor

**João Gabriel Guimarães Batista**
Orientação: Prof. Bruno Vasconcelos
Projeto Integrador · Análise e Desenvolvimento de Sistemas · Unifacisa · 2026
