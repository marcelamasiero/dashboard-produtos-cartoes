/**
 * Dados.gs
 * Gera os dados FICTÍCIOS do dashboard de produtos financeiros do Cartão Aurora
 * (banco e cartão inventados), na visão transacional: 24 meses de contratações,
 * carteira, juros, custo de captação, perdas e orçamento.
 *
 * JavaScript puro, sem serviços do Apps Script, para rodar no servidor do Apps
 * Script e também no navegador (versão de demonstração).
 *
 * Cada linha é um mês x produto x canal x faixa de risco. Em produção, essas
 * linhas viriam de uma consulta ao BigQuery (veja Code.gs).
 */

var PRODUTOS_CONFIG = {
  mesFinal: '2026-11',
  meses: 24,
  semente: 20261121,
  custoCaptacaoMes: 0.0115, // custo do dinheiro para o banco, % ao mês sobre a carteira

  produtos: [
    // contratado: R$ por mês no início da série; taxa: % a.m.; prazo: meses;
    // pd: perda mensal sobre a carteira; inad: % da carteira com 90+ dias de atraso;
    // crescimento: variação anual do volume; sazon: efeito por mês (jan..dez)
    { nome: 'Parcelamento da fatura', contratado: 42e6, ticket: 2400, taxa: 0.085, prazo: 10, pd: 0.011, inad: 0.085, crescimento: 0.14,
      sazon: [1.25, 1.12, 0.98, 0.95, 0.96, 0.97, 0.98, 0.97, 0.95, 0.97, 1.00, 1.10] },
    { nome: 'Rotativo', contratado: 58e6, ticket: 1700, taxa: 0.142, prazo: 2, pd: 0.032, inad: 0.24, crescimento: -0.06,
      sazon: [1.22, 1.15, 1.00, 0.97, 0.96, 0.95, 0.96, 0.95, 0.94, 0.96, 0.99, 1.05] },
    { nome: 'Crédito pessoal no cartão', contratado: 26e6, ticket: 3600, taxa: 0.064, prazo: 12, pd: 0.008, inad: 0.062, crescimento: 0.27,
      sazon: [1.08, 1.04, 1.00, 0.98, 1.00, 1.02, 0.99, 0.98, 0.97, 0.99, 1.01, 0.95] },
    { nome: 'Empréstimo pessoal', contratado: 31e6, ticket: 6200, taxa: 0.048, prazo: 24, pd: 0.006, inad: 0.055, crescimento: 0.09,
      sazon: [1.18, 1.10, 1.02, 0.97, 0.95, 1.06, 0.98, 0.96, 0.95, 0.96, 0.97, 0.90] },
    { nome: 'Saque no crédito', contratado: 7e6, ticket: 850, taxa: 0.128, prazo: 6, pd: 0.021, inad: 0.16, crescimento: 0.03,
      sazon: [1.10, 1.05, 1.00, 0.98, 0.98, 0.99, 1.00, 0.99, 0.98, 0.99, 1.00, 0.95] }
  ],

  canais: [
    { nome: 'App', parcela: 0.60, taxa: 0.97 },
    { nome: 'Central de atendimento', parcela: 0.25, taxa: 1.03 },
    { nome: 'Lojas parceiras', parcela: 0.15, taxa: 1.05 }
  ],

  riscos: [
    { nome: 'Risco baixo', parcela: 0.45, taxa: 0.80, pd: 0.40, inad: 0.45 },
    { nome: 'Risco médio', parcela: 0.35, taxa: 1.00, pd: 1.00, inad: 1.00 },
    { nome: 'Risco alto',  parcela: 0.20, taxa: 1.35, pd: 2.70, inad: 2.30 }
  ],

  // Meta de volume para 2026 em relação a 2025, por produto (o orçamento)
  metaVolume2026: {
    'Parcelamento da fatura': 0.16,
    'Rotativo': 0.00,
    'Crédito pessoal no cartão': 0.35,
    'Empréstimo pessoal': 0.08,
    'Saque no crédito': 0.05
  }
};

function gerarDadosFicticios() {
  var cfg = PRODUTOS_CONFIG;
  var rnd = criarAleatorio_(cfg.semente);
  var meses = listaMeses_(cfg.mesFinal, cfg.meses);
  var linhas = [];
  var realProdutoMes = {}; // para montar o orçamento

  cfg.produtos.forEach(function (p) {
    cfg.canais.forEach(function (c) {
      cfg.riscos.forEach(function (r) {
        var fracao = c.parcela * r.parcela;
        var amort = 1 / p.prazo;
        // carteira inicial em regime: originação / amortização
        var saldo = p.contratado * fracao / amort;
        var inadAtual = p.inad * r.inad;

        meses.forEach(function (m, i) {
          var mes = +m.slice(5, 7);
          var anos = i / 12;
          var volume = p.contratado * fracao * Math.pow(1 + p.crescimento, anos) * p.sazon[mes - 1] * (1 + normal_(rnd) * 0.035);
          var taxa = p.taxa * c.taxa * r.taxa * (1 + normal_(rnd) * 0.01);
          // inadimplência anda devagar; no rotativo, a regra que limitou os juros reduz a perda com o tempo
          var alvoInad = p.inad * r.inad * (p.nome === 'Rotativo' ? 1 - 0.10 * anos : 1);
          inadAtual = inadAtual * 0.85 + alvoInad * 0.15 + normal_(rnd) * 0.002 * r.inad;

          var saldoAnterior = saldo;
          saldo = saldo * (1 - amort) + volume;
          var saldoMedio = (saldo + saldoAnterior) / 2;
          var juros = saldoMedio * taxa * (1 - inadAtual); // carteira em atraso não gera receita
          var captacao = saldoMedio * cfg.custoCaptacaoMes;
          var perdas = saldoMedio * p.pd * r.pd * (1 + normal_(rnd) * 0.08);
          var novos = Math.round(volume / (p.ticket * (1 + normal_(rnd) * 0.03)));
          var ativos = Math.round(saldo / (p.ticket * 0.7 * Math.min(p.prazo, 6) / 2 + p.ticket * 0.3));

          linhas.push({
            m: m, produto: p.nome, canal: c.nome, risco: r.nome,
            novos: novos, ativos: ativos,
            contratado: arred_(volume), saldo: arred_(saldo),
            juros: arred_(juros), captacao: arred_(captacao), perdas: arred_(perdas),
            vencido90: arred_(saldo * Math.max(0, inadAtual)),
            taxaXvalor: arred_(taxa * volume * 10000) / 10000, // para a taxa média ponderada pelo valor
            prazoXvalor: arred_(p.prazo * (r.nome === 'Risco alto' ? 0.9 : 1) * volume)
          });

          var k = p.nome + '|' + m;
          if (!realProdutoMes[k]) realProdutoMes[k] = { contratado: 0, saldo: 0, juros: 0, captacao: 0, perdas: 0 };
          var t = realProdutoMes[k];
          t.contratado += volume; t.saldo += saldo; t.juros += juros; t.captacao += captacao; t.perdas += perdas;
        });
      });
    });
  });

  // Orçamento 2026: 2025 realizado x (1 + meta), com o mesmo desenho de margem
  var orcado = [];
  cfg.produtos.forEach(function (p) {
    for (var mes = 1; mes <= 12; mes++) {
      var mm = (mes < 10 ? '0' : '') + mes;
      var base = realProdutoMes[p.nome + '|2025-' + mm];
      if (!base) continue;
      var meta = 1 + cfg.metaVolume2026[p.nome];
      var metaCarteira = 1 + cfg.metaVolume2026[p.nome] * 0.8;
      var margem = (base.juros - base.captacao) * metaCarteira;
      orcado.push({
        m: '2026-' + mm, produto: p.nome,
        contratado: arred_(base.contratado * meta),
        saldo: arred_(base.saldo * metaCarteira),
        juros: arred_(base.juros * metaCarteira),
        margem: arred_(margem),
        margemAP: arred_(margem - base.perdas * metaCarteira * 0.95)
      });
    }
  });

  return {
    mesFinal: cfg.mesFinal,
    produtos: cfg.produtos.map(function (p) { return p.nome; }),
    canais: cfg.canais.map(function (c) { return c.nome; }),
    riscos: cfg.riscos.map(function (r) { return r.nome; }),
    linhas: linhas,
    orcado: orcado
  };
}

/* ------------------------------------------------------------ auxiliares */

function listaMeses_(final, n) {
  var ano = +final.slice(0, 4), mes = +final.slice(5, 7);
  var lista = [];
  for (var i = 0; i < n; i++) {
    lista.unshift(ano + '-' + (mes < 10 ? '0' : '') + mes);
    mes--; if (mes === 0) { mes = 12; ano--; }
  }
  return lista;
}

function arred_(x) { return Math.round(x * 100) / 100; }

function criarAleatorio_(semente) {
  var a = semente >>> 0;
  return function () { // mulberry32
    a = (a + 0x6D2B79F5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normal_(rnd) {
  var u = 1 - rnd(), v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
