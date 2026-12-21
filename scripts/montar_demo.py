"""
Monta demo/index.html: a mesma página do Apps Script (Index.html) com o gerador de
dados fictícios (Dados.gs) embutido, para abrir no navegador ou no GitHub Pages
sem precisar do Google Apps Script.

Uso:
    python scripts/montar_demo.py
"""
from pathlib import Path

raiz = Path(__file__).resolve().parents[1]
pagina = (raiz / "apps-script" / "Index.html").read_text(encoding="utf-8")
dados = (raiz / "apps-script" / "Dados.gs").read_text(encoding="utf-8")
pagina = pagina.replace("<base target=\"_top\">\n", "")
pagina = pagina.replace(
    "</title>",
    "</title>\n<meta name=\"claude:search\" content=\"Dashboard de produtos financeiros de um cartão fictício (parcelamento da fatura, rotativo, crédito e empréstimo pessoal, saque) na visão transacional, "
    "no formato de um web app do Google Apps Script. Mostra valor contratado, carteira, taxa, prazo, receita, margem financeira, inadimplência, real x orçado, comparação com o ano anterior e acumulado no ano, "
    "com filtros por produto, canal e faixa de risco. Dados fictícios.\">",
    1,
)
pagina = pagina.replace("<!--DADOS_DEMO-->", "<script>\n" + dados + "\n</script>")
destino = raiz / "demo" / "index.html"
destino.write_text(pagina, encoding="utf-8")
print(f"Demo salva em {destino}")
