/**
 * Code.gs
 * Dashboard dos produtos financeiros do Cartão Aurora, na visão transacional:
 * parcelamento da fatura, rotativo, crédito pessoal no cartão, empréstimo pessoal
 * e saque no crédito.
 *
 * Todos os nomes (banco, cartão, projeto, tabelas) e todos os números são FICTÍCIOS.
 *
 * Como publicar:
 *   1. Crie um projeto em script.google.com e copie Code.gs, Dados.gs, Index.html e appsscript.json.
 *   2. Implantar > Nova implantação > Aplicativo da Web.
 *   3. Abra o link gerado.
 */

var CONFIG = {
  titulo: 'Produtos financeiros do Cartão Aurora',
  // Fonte dos dados: 'ficticio' (gerado em Dados.gs) ou 'bigquery'
  fonte: 'ficticio',
  projetoBigQuery: 'meu-projeto',  // nome de exemplo
  // Resumo mensal no Google Chat: webhook de um espaço (deixe vazio para não enviar)
  webhookChat: ''
};

function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle(CONFIG.titulo)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Chamado pela página com google.script.run.obterDados() */
function obterDados() {
  var dados = CONFIG.fonte === 'bigquery' ? consultarBigQuery_() : gerarDadosFicticios();
  return JSON.stringify(dados);
}

/* ------------------------------------------------------------ BigQuery */

/**
 * Exemplo de como a consulta ficaria em produção. Os nomes de projeto, dataset,
 * tabelas e colunas são de exemplo. Requer o serviço avançado "BigQuery" ativado.
 *
 * A lógica que importa:
 * - contratações (valor, taxa, prazo) vêm da base de contratos, pela data de contratação;
 * - saldo, atraso e contratos ativos vêm da foto mensal da carteira (último dia do mês);
 * - juros, captação e perdas vêm da base contábil gerencial, pelo mês de competência;
 * - taxa e prazo médios são ponderados pelo valor contratado, nunca média simples.
 */
function consultarBigQuery_() {
  var sql = [
    'WITH contratos AS (',
    '  SELECT FORMAT_DATE("%Y-%m", data_contratacao) AS m, produto, canal, faixa_risco AS risco,',
    '         COUNT(DISTINCT id_cliente) AS novos,',
    '         SUM(valor_contratado) AS contratado,',
    '         SUM(taxa_mensal * valor_contratado) AS taxaXvalor,',
    '         SUM(prazo_meses * valor_contratado) AS prazoXvalor',
    '  FROM `meu-projeto.credito.contratos`',
    '  WHERE data_contratacao >= DATE_TRUNC(DATE_SUB(CURRENT_DATE(), INTERVAL 24 MONTH), MONTH)',
    '  GROUP BY 1, 2, 3, 4',
    '), carteira AS (',
    '  SELECT FORMAT_DATE("%Y-%m", data_base) AS m, produto, canal, faixa_risco AS risco,',
    '         COUNT(DISTINCT id_contrato) AS ativos,',
    '         SUM(saldo_devedor) AS saldo,',
    '         SUM(IF(dias_atraso > 90, saldo_devedor, 0)) AS vencido90',
    '  FROM `meu-projeto.credito.carteira_mensal`',
    '  WHERE data_base = LAST_DAY(data_base)',
    '  GROUP BY 1, 2, 3, 4',
    '), resultado AS (',
    '  SELECT competencia AS m, produto, canal, faixa_risco AS risco,',
    '         SUM(receita_juros) AS juros, SUM(custo_captacao) AS captacao, SUM(despesa_pdd) AS perdas',
    '  FROM `meu-projeto.gerencial.resultado_credito`',
    '  GROUP BY 1, 2, 3, 4',
    ')',
    'SELECT * FROM contratos FULL JOIN carteira USING (m, produto, canal, risco)',
    'FULL JOIN resultado USING (m, produto, canal, risco)',
    'ORDER BY m'
  ].join('\n');

  var resposta = BigQuery.Jobs.query({ query: sql, useLegacySql: false }, CONFIG.projetoBigQuery);
  // ... converter resposta.rows para o formato de gerarDadosFicticios() e juntar o orçamento
  throw new Error('Exemplo ilustrativo: ajuste a conversão para as suas tabelas.');
}

/* ------------------------------------------------------------ resumo mensal */

/**
 * Manda no Google Chat o realizado x orçado do último mês, por produto.
 * Agende com criarGatilhoMensal() para rodar no dia 3 de cada mês.
 */
function enviarResumoMensal() {
  if (!CONFIG.webhookChat) return;
  var dados = JSON.parse(obterDados());
  var mes = dados.mesFinal;
  var linhas = dados.produtos.map(function (p) {
    var real = 0, orc = 0;
    dados.linhas.forEach(function (l) { if (l.m === mes && l.produto === p) real += l.contratado; });
    dados.orcado.forEach(function (o) { if (o.m === mes && o.produto === p) orc += o.contratado; });
    var atingimento = orc ? Math.round(real / orc * 100) + '% do orçado' : 'sem orçado';
    return '• ' + p + ': R$ ' + (real / 1e6).toFixed(1).replace('.', ',') + ' mi (' + atingimento + ')';
  });
  var texto = '*Produtos do Cartão Aurora, valor contratado em ' + mes + '*\n' + linhas.join('\n');
  UrlFetchApp.fetch(CONFIG.webhookChat, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ text: texto })
  });
}

function criarGatilhoMensal() {
  ScriptApp.newTrigger('enviarResumoMensal').timeBased().onMonthDay(3).atHour(9).create();
}
