# Dashboard de produtos financeiros de cartão (Google Apps Script)

> Projeto de portfólio. O banco, o **Cartão Aurora**, os produtos e todos os números são **fictícios**, gerados pelo próprio código.

Web app em **Google Apps Script** com a visão transacional dos produtos de crédito ligados a um cartão: quanto foi contratado, quanto está na carteira, quanto rende de juros, quanto sobra de margem depois do custo do dinheiro e das perdas, e como tudo isso está contra o orçamento e contra o ano anterior.

**[Ver a demonstração](https://marcelamasiero.github.io/dashboard-produtos-cartoes/demo/)**: a mesma página, rodando no navegador com os dados fictícios.

## Produtos

Parcelamento da fatura · Rotativo · Crédito pessoal no cartão · Empréstimo pessoal · Saque no crédito

## O que o dashboard mostra

| Bloco | Para que serve |
|---|---|
| **Indicadores** | Valor contratado, clientes novos, contratos ativos, saldo da carteira, receita de juros, margem financeira, margem após perdas, taxa média, prazo médio e inadimplência 90+, cada um contra o ano anterior e, quando existe, contra o orçado |
| **Meta do ano** | Velocímetros com o acumulado do ano (YTD) contra o orçado: valor contratado, saldo, receita de juros e margem após perdas |
| **Real x orçado mês a mês** | Linhas do realizado e do orçado, mês a mês ou acumuladas desde janeiro |
| **Destaques** | Frases geradas automaticamente: crescimento, produto mais longe da meta, mudança de mix da carteira, inadimplência e rentabilidade por faixa de risco |
| **Composição por produto** | Área empilhada de 24 meses (saldo, margem após perdas, receita ou valor contratado), uma cor por produto |
| **Real x orçado por produto** | Realizado e orçado lado a lado, para o indicador escolhido |
| **Da receita à margem** | De cada R$ 100 de juros, quanto vai para o custo de captação, quanto para perdas e quanto sobra |
| **Risco x retorno** | Bolhas com taxa média x inadimplência, do tamanho da carteira de cada produto |
| **Peso na carteira x peso na margem** | Quais produtos geram mais margem do que o espaço que ocupam na carteira |
| **Ano atual x ano anterior** | Mês a mês, para separar crescimento de sazonalidade |
| **Rentabilidade por produto, canal e faixa de risco** | Contratado, crescimento, carteira, taxa, prazo, receita, margens e inadimplência, com a margem após perdas sobre a carteira destacada |

Três visões de período: **mês** (com comparação contra o mesmo mês do ano anterior e contra o mês anterior), **acumulado no ano** (YTD) e **12 meses**. Dá para trocar o mês de referência e filtrar por produto, canal de contratação e faixa de risco.

## Decisões de análise

- **Fluxo soma, estoque não.** Valor contratado, juros, captação e perdas somam no período. Saldo, contratos ativos e atraso são a foto do último mês do período: somar saldos de 11 meses não significa nada.
- **Taxa e prazo médios são ponderados pelo valor contratado.** A média simples daria o mesmo peso a um contrato de R$ 500 e a um de R$ 20 mil.
- **Comparação sempre com o mesmo período do ano anterior** (YoY), para não confundir sazonalidade (janeiro é mês de fatura alta) com crescimento.
- **A margem é mostrada antes e depois das perdas.** O rotativo tem a maior taxa, mas também a maior inadimplência. Olhar só a taxa ou só a margem financeira esconde quanto de fato sobra.
- **O orçamento é por produto**, então ele some quando o filtro é de canal ou de faixa de risco, em vez de mostrar uma meta rateada que ninguém aprovou.
- **Contratos ativos contam um cliente em cada produto.** Quem tem parcelamento e empréstimo aparece nos dois, e o dashboard avisa isso.

## Como publicar no Google Apps Script

1. Crie um projeto em [script.google.com](https://script.google.com).
2. Copie os arquivos da pasta `apps-script/`: `Code.gs`, `Dados.gs`, `Index.html` e `appsscript.json` (este último aparece em Configurações do projeto > Mostrar o arquivo de manifesto).
3. Clique em **Implantar > Nova implantação > Aplicativo da Web** e abra o link.

Opcional:

- `consultarBigQuery_()` mostra como seria a consulta em produção, juntando contratos, foto mensal da carteira e resultado gerencial (nomes de tabela de exemplo).
- Com `CONFIG.webhookChat` preenchido e `criarGatilhoMensal()` rodado uma vez, o script manda todo dia 3 o realizado x orçado do mês anterior num espaço do Google Chat.

## Estrutura

```
├── apps-script/
│   ├── Code.gs            # servidor: entrega a página, lê os dados, resumo mensal no Google Chat
│   ├── Dados.gs           # gerador dos dados fictícios e do orçamento (JavaScript puro)
│   ├── Index.html         # a página: CSS, gráficos em SVG e toda a lógica de agregação
│   └── appsscript.json    # manifesto do projeto
├── demo/index.html        # a mesma página com os dados embutidos, para abrir no navegador
└── scripts/montar_demo.py # gera a demo a partir dos arquivos do Apps Script
```

Os gráficos são desenhados em SVG, sem bibliotecas externas, para a página carregar rápido dentro do Apps Script.

---
Feito por [Marcela Masiero](https://github.com/marcelamasiero) · [LinkedIn](https://www.linkedin.com/in/marcelacmasiero)
