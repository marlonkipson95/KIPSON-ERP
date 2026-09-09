import {
  SimulacaoInput,
  ProdutoOutput,
  MotorFiscalOutput,
  TipoOperacao,
  ItemOrcamento,
  OrcamentoDetalhado,
  RelatorioConsolidadoEstoque,
} from '../types';

export function round2(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function formatCurrencyBRL(num: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(num);
}

export function formatPercent(num: number, decimals: number = 2): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num) + '%';
}

/**
 * Realiza os cálculos de precificação e tributação para um produto
 */
export function calcularProdutoFiscal(input: SimulacaoInput): ProdutoOutput {
  const precoCompraBruto = round2(Math.max(0, input.preco_compra_bruto || 0));

  // Custo líquido: se fornecido diretamente, usa; senão calcula com base no crédito informado ou assume 0% de crédito
  let custoLiquido = precoCompraBruto;
  if (input.custo_liquido_unitario !== undefined && input.custo_liquido_unitario !== null) {
    custoLiquido = round2(Math.max(0, input.custo_liquido_unitario));
  } else if (input.credito_tributario_pct !== undefined) {
    const fatorCredito = Math.max(0, 1 - input.credito_tributario_pct / 100);
    custoLiquido = round2(precoCompraBruto * fatorCredito);
  }

  const aliquotaCbsPct = round2(Math.max(0, input.aliquota_cbs_pct || 0));
  const aliquotaIbsPct = round2(Math.max(0, input.aliquota_ibs_pct || 0));
  const aliquotaIpiPct = round2(Math.max(0, input.aliquota_ipi_pct || 0));
  const aliquotaTotalImpostosPct = aliquotaCbsPct + aliquotaIbsPct + aliquotaIpiPct;
  const aliquotaTotalFrac = aliquotaTotalImpostosPct / 100;

  let precoVendaFinal = 0;
  let lucroUnitario = 0;
  let margemRealPct = 0;

  if (input.modo === 'MARGEM_ALVO') {
    // MODO A: Formação de Preço (Markup por dentro)
    // Preço de Venda = Custo Líquido / (1 - (Alíquota Total Impostos + Margem Lucro))
    const margemDesejadaPct = Math.max(0, input.margem_lucro_desejada_pct ?? 20);
    const margemDesejadaFrac = margemDesejadaPct / 100;
    const divisor = 1 - (aliquotaTotalFrac + margemDesejadaFrac);

    if (divisor > 0.001) {
      precoVendaFinal = round2(custoLiquido / divisor);
    } else {
      // Caso a soma dos impostos com a margem seja 100% ou mais (impossível em markup por dentro puro)
      precoVendaFinal = round2(custoLiquido * (1 + margemDesejadaFrac + aliquotaTotalFrac));
    }

    const valorCbs = round2(precoVendaFinal * (aliquotaCbsPct / 100));
    const valorIbs = round2(precoVendaFinal * (aliquotaIbsPct / 100));
    const valorIpi = round2(precoVendaFinal * (aliquotaIpiPct / 100));
    const totalImpostos = round2(valorCbs + valorIbs + valorIpi);

    lucroUnitario = round2(precoVendaFinal - totalImpostos - custoLiquido);
    margemRealPct = precoVendaFinal > 0 ? round2((lucroUnitario / precoVendaFinal) * 100) : 0;
  } else {
    // MODO B: Preço de Venda Fixo
    // O usuário informa o preço de compra e o preço que quer vender
    precoVendaFinal = round2(Math.max(0, input.preco_venda_fixo || 0));

    const valorCbs = round2(precoVendaFinal * (aliquotaCbsPct / 100));
    const valorIbs = round2(precoVendaFinal * (aliquotaIbsPct / 100));
    const valorIpi = round2(precoVendaFinal * (aliquotaIpiPct / 100));
    const totalImpostos = round2(valorCbs + valorIbs + valorIpi);

    lucroUnitario = round2(precoVendaFinal - totalImpostos - custoLiquido);
    margemRealPct = precoVendaFinal > 0 ? round2((lucroUnitario / precoVendaFinal) * 100) : 0;
  }

  const valorCbsReais = round2(precoVendaFinal * (aliquotaCbsPct / 100));
  const valorIbsReais = round2(precoVendaFinal * (aliquotaIbsPct / 100));
  const valorIpiReais = round2(precoVendaFinal * (aliquotaIpiPct / 100));
  const totalImpostosReais = round2(valorCbsReais + valorIbsReais + valorIpiReais);

  const qtdEstoque = Math.max(0, Math.floor(input.quantidade_estoque || 0));
  const valorTotalCustoBruto = round2(qtdEstoque * precoCompraBruto);
  const valorTotalCustoLiquido = round2(qtdEstoque * custoLiquido);
  const faturamentoEstimadoTotal = round2(qtdEstoque * precoVendaFinal);
  const lucroTotalEstimado = round2(qtdEstoque * lucroUnitario);

  return {
    sku: input.sku || 'SKU-001',
    descricao: input.descricao || 'Produto sem descrição',
    ncm: input.ncm || '0000.00.00',
    quantidade_estoque: qtdEstoque,
    custos: {
      preco_compra_bruto: precoCompraBruto,
      custo_liquido_unitario: custoLiquido,
    },
    tributos_unitarios: {
      aliquota_cbs_pct: aliquotaCbsPct,
      valor_cbs_reais: valorCbsReais,
      aliquota_ibs_pct: aliquotaIbsPct,
      valor_ibs_reais: valorIbsReais,
      aliquota_ipi_pct: aliquotaIpiPct,
      valor_ipi_reais: valorIpiReais,
      total_impostos_reais: totalImpostosReais,
    },
    precificacao: {
      modo_utilizado: input.modo,
      preco_venda_final: precoVendaFinal,
      lucro_unitario_reais: lucroUnitario,
      margem_lucro_real_pct: margemRealPct,
    },
    visao_estoque_consolidada: {
      valor_total_custo_bruto: valorTotalCustoBruto,
      valor_total_custo_liquido: valorTotalCustoLiquido,
      faturamento_estimado_total: faturamentoEstimadoTotal,
      lucro_total_estimado: lucroTotalEstimado,
    },
  };
}

/**
 * Gera o texto do resumo explicativo em português claro
 */
export function gerarResumoExplicativo(
  tipo: TipoOperacao,
  produto: ProdutoOutput,
  orcamento?: OrcamentoDetalhado,
  relatorio?: RelatorioConsolidadoEstoque
): string {
  const { custos, tributos_unitarios, precificacao, visao_estoque_consolidada } = produto;
  const aliqTotal = round2(
    tributos_unitarios.aliquota_cbs_pct +
    tributos_unitarios.aliquota_ibs_pct +
    tributos_unitarios.aliquota_ipi_pct
  );

  if (tipo === 'ORCAMENTO' && orcamento) {
    return (
      `Orçamento #${orcamento.numero_orcamento} gerado para ${orcamento.cliente || 'Cliente Consumidor'} com ` +
      `${orcamento.itens.length} item(ns). Valor Total Geral: ${formatCurrencyBRL(orcamento.valor_total_geral)}. ` +
      `Quadro tributário transparente: CBS = ${formatCurrencyBRL(orcamento.quadro_tributario_consolidado.total_cbs_reais)}, ` +
      `IBS = ${formatCurrencyBRL(orcamento.quadro_tributario_consolidado.total_ibs_reais)}, ` +
      `IPI = ${formatCurrencyBRL(orcamento.quadro_tributario_consolidado.total_ipi_reais)} ` +
      `(Total de Tributos: ${formatCurrencyBRL(orcamento.quadro_tributario_consolidado.total_tributos_reais)} ` +
      `ou ${formatPercent(orcamento.quadro_tributario_consolidado.carga_tributaria_efetiva_pct)} da receita bruta). ` +
      `Lucro operacional estimado no pedido: ${formatCurrencyBRL(orcamento.lucro_total_orcamento)}.`
    );
  }

  if (tipo === 'RELATORIO_ESTOQUE' && relatorio) {
    return (
      `Relatório consolidado de inventário com ${relatorio.total_itens_cadastrados} itens e ` +
      `${relatorio.total_unidades_estoque} unidades físicas. Custo bruto de aquisição em estoque: ` +
      `${formatCurrencyBRL(relatorio.valor_total_estoque_bruto)}; Custo líquido deduzido de créditos: ` +
      `${formatCurrencyBRL(relatorio.valor_total_estoque_liquido)}. Faturamento potencial total projetado ` +
      `em ${formatCurrencyBRL(relatorio.faturamento_potencial_total)} gerando um lucro bruto projetado de ` +
      `${formatCurrencyBRL(relatorio.lucro_potencial_total)}.`
    );
  }

  if (precificacao.modo_utilizado === 'MARGEM_ALVO') {
    return (
      `Operação '${tipo}': Precificação calculada pelo MODO A (Margem Desejada). ` +
      `Partindo do custo líquido unitário de ${formatCurrencyBRL(custos.custo_liquido_unitario)} ` +
      `(custo bruto NF de ${formatCurrencyBRL(custos.preco_compra_bruto)}), aplicou-se a fórmula de markup por dentro ` +
      `com carga tributária total de ${formatPercent(aliqTotal)} (CBS ${formatPercent(tributos_unitarios.aliquota_cbs_pct)}, ` +
      `IBS ${formatPercent(tributos_unitarios.aliquota_ibs_pct)} e IPI ${formatPercent(tributos_unitarios.aliquota_ipi_pct)}) ` +
      `e margem desejada de ${formatPercent(precificacao.margem_lucro_real_pct)}. O preço final de venda apurado é ` +
      `${formatCurrencyBRL(precificacao.preco_venda_final)}, embutindo ${formatCurrencyBRL(tributos_unitarios.total_impostos_reais)} em tributos ` +
      `e resultando em lucro líquido unitário de ${formatCurrencyBRL(precificacao.lucro_unitario_reais)} (${formatPercent(precificacao.margem_lucro_real_pct)} sobre a receita). ` +
      `Para o lote em estoque (${produto.quantidade_estoque} un.), o faturamento previsto é ` +
      `${formatCurrencyBRL(visao_estoque_consolidada.faturamento_estimado_total)} e o lucro total de ${formatCurrencyBRL(visao_estoque_consolidada.lucro_total_estimado)}.`
    );
  } else {
    return (
      `Operação '${tipo}': Precificação calculada pelo MODO B (Preço Fixo). ` +
      `Para o preço de venda estipulado de ${formatCurrencyBRL(precificacao.preco_venda_final)}, foram deduzidos os impostos incidentes ` +
      `no montante de ${formatCurrencyBRL(tributos_unitarios.total_impostos_reais)} (CBS: ${formatCurrencyBRL(tributos_unitarios.valor_cbs_reais)}, ` +
      `IBS: ${formatCurrencyBRL(tributos_unitarios.valor_ibs_reais)}, IPI: ${formatCurrencyBRL(tributos_unitarios.valor_ipi_reais)}), ` +
      `correspondendo a ${formatPercent(aliqTotal)} de alíquota total. Descontando o custo líquido de aquisição de ` +
      `${formatCurrencyBRL(custos.custo_liquido_unitario)}, apurou-se um lucro líquido unitário de ${formatCurrencyBRL(precificacao.lucro_unitario_reais)}, ` +
      `representando uma margem líquida real de ${formatPercent(precificacao.margem_lucro_real_pct)} sobre o preço de venda. ` +
      `Para as ${produto.quantidade_estoque} unidades em estoque, a projeção de lucro total é de ${formatCurrencyBRL(visao_estoque_consolidada.lucro_total_estimado)}.`
    );
  }
}

/**
 * Constrói a saída JSON estrita e padronizada do motor
 */
export function construirMotorOutput(
  tipo: TipoOperacao,
  produto: ProdutoOutput,
  orcamento?: OrcamentoDetalhado,
  relatorio?: RelatorioConsolidadoEstoque
): MotorFiscalOutput {
  return {
    tipo_operacao: tipo,
    produto,
    ...(orcamento ? { orcamento_detalhado: orcamento } : {}),
    ...(relatorio ? { relatorio_consolidado: relatorio } : {}),
    resumo_explicativo: gerarResumoExplicativo(tipo, produto, orcamento, relatorio),
  };
}

/**
 * Calcula um orçamento completo a partir de uma lista de itens
 */
export function calcularOrcamento(
  itens: {
    sku: string;
    descricao: string;
    ncm: string;
    quantidade: number;
    preco_unitario: number;
    custo_unitario: number;
    aliquota_cbs_pct: number;
    aliquota_ibs_pct: number;
    aliquota_ipi_pct: number;
  }[],
  numeroOrcamento: string = 'ORC-' + Math.floor(1000 + Math.random() * 9000),
  cliente: string = 'Cliente Consumidor Final'
): OrcamentoDetalhado {
  const itensProcessados: ItemOrcamento[] = itens.map((it, idx) => {
    const qtd = Math.max(1, it.quantidade);
    const precoUnit = round2(it.preco_unitario);
    const subtotal = round2(qtd * precoUnit);
    const custoUnit = round2(it.custo_unitario || precoUnit * 0.6);

    const vCbs = round2(subtotal * (it.aliquota_cbs_pct / 100));
    const vIbs = round2(subtotal * (it.aliquota_ibs_pct / 100));
    const vIpi = round2(subtotal * (it.aliquota_ipi_pct / 100));
    const totalTributosItem = round2(vCbs + vIbs + vIpi);
    const custoTotalItem = round2(qtd * custoUnit);
    const lucroItem = round2(subtotal - totalTributosItem - custoTotalItem);

    return {
      id: 'item-' + (idx + 1),
      sku: it.sku,
      descricao: it.descricao,
      ncm: it.ncm,
      quantidade: qtd,
      preco_unitario: precoUnit,
      custo_unitario: custoUnit,
      subtotal,
      aliquota_cbs_pct: it.aliquota_cbs_pct,
      valor_cbs: vCbs,
      aliquota_ibs_pct: it.aliquota_ibs_pct,
      valor_ibs: vIbs,
      aliquota_ipi_pct: it.aliquota_ipi_pct,
      valor_ipi: vIpi,
      total_tributos_item: totalTributosItem,
      lucro_item: lucroItem,
    };
  });

  const totalCbs = round2(itensProcessados.reduce((acc, it) => acc + it.valor_cbs, 0));
  const totalIbs = round2(itensProcessados.reduce((acc, it) => acc + it.valor_ibs, 0));
  const totalIpi = round2(itensProcessados.reduce((acc, it) => acc + it.valor_ipi, 0));
  const totalTributos = round2(totalCbs + totalIbs + totalIpi);
  const valorTotalGeral = round2(itensProcessados.reduce((acc, it) => acc + it.subtotal, 0));
  const custoTotal = round2(itensProcessados.reduce((acc, it) => acc + it.quantidade * it.custo_unitario, 0));
  const lucroTotal = round2(valorTotalGeral - totalTributos - custoTotal);
  const cargaEfetiva = valorTotalGeral > 0 ? round2((totalTributos / valorTotalGeral) * 100) : 0;

  return {
    numero_orcamento: numeroOrcamento,
    cliente,
    data_emissao: new Date().toLocaleDateString('pt-BR'),
    itens: itensProcessados,
    quadro_tributario_consolidado: {
      total_cbs_reais: totalCbs,
      total_ibs_reais: totalIbs,
      total_ipi_reais: totalIpi,
      total_tributos_reais: totalTributos,
      carga_tributaria_efetiva_pct: cargaEfetiva,
    },
    valor_total_geral: valorTotalGeral,
    custo_total_orcamento: custoTotal,
    lucro_total_orcamento: lucroTotal,
  };
}
