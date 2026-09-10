import React, { useState, useMemo } from 'react';
import {
  SimulacaoInput,
  ProdutoOutput,
  ModoPrecificacao,
  NcmInfo,
  TaxCalculationResult,
} from '../types';
import {
  calcularProdutoFiscal,
  formatCurrencyBRL,
  formatPercent,
  gerarResumoExplicativo,
  round2,
} from '../utils/calculator';
import { calculateTaxes } from '../utils/taxEngine';
import { getTemporalTaxReference } from '../utils/taxTemporalEngine';
import { NCM_DATABASE, searchNcms, findNcm, formatNcm, normalizeNcm } from '../data/ncms';
import {
  Percent,
  DollarSign,
  TrendingUp,
  Boxes,
  Info,
  Check,
  Copy,
  PlusCircle,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  Search,
  Scale,
  FileText,
  ChevronDown,
  ChevronUp,
  Sparkles,
  RefreshCw,
  CalendarClock,
} from 'lucide-react';

interface PricingSimulatorProps {
  onSaveToStock: (produto: ProdutoOutput) => void;
  onAddToQuote: (produto: ProdutoOutput, quantidade: number) => void;
  initialProduct?: ProdutoOutput | null;
}

export const PricingSimulator: React.FC<PricingSimulatorProps> = ({
  onSaveToStock,
  onAddToQuote,
  initialProduct,
}) => {
  // Estado do formulário de simulação
  const [sku, setSku] = useState(initialProduct?.sku || 'PROD-101');
  const [descricao, setDescricao] = useState(
    initialProduct?.descricao || 'Notebook Empresarial Core i5 16GB'
  );
  const [ncm, setNcm] = useState(initialProduct?.ncm || '8471.30.12');
  const [ncmSearch, setNcmSearch] = useState('');
  const [isNcmDropdownOpen, setIsNcmDropdownOpen] = useState(false);
  const [quantidadeEstoque, setQuantidadeEstoque] = useState(
    initialProduct?.quantidade_estoque || 20
  );

  // Custos de entrada
  const [precoCompraBruto, setPrecoCompraBruto] = useState<number>(
    initialProduct?.custos.preco_compra_bruto || 2500
  );
  const [usarCreditoEntrada, setUsarCreditoEntrada] = useState(false);
  const [creditoEntradaPct, setCreditoEntradaPct] = useState<number>(26.5);
  const [custoLiquidoCustom, setCustoLiquidoCustom] = useState<number | ''>('');

  // Modo e valores
  const [modo, setModo] = useState<ModoPrecificacao>(
    initialProduct?.precificacao.modo_utilizado || 'MARGEM_ALVO'
  );
  const [margemDesejadaPct, setMargemDesejadaPct] = useState<number>(
    initialProduct?.precificacao.modo_utilizado === 'MARGEM_ALVO'
      ? initialProduct.precificacao.margem_lucro_real_pct
      : 20
  );
  const [precoVendaFixo, setPrecoVendaFixo] = useState<number>(
    initialProduct?.precificacao.modo_utilizado === 'PRECO_FIXO'
      ? initialProduct.precificacao.preco_venda_final
      : 3800
  );

  // Data de simulação fiscal (padrão hoje ou ano de teste 2026)
  const [dataSimulacao, setDataSimulacao] = useState<string>('2026-09-10');

  // Alíquotas baseadas na temporalidade da reforma
  const initialTempRef = useMemo(() => {
    return getTemporalTaxReference(dataSimulacao, initialProduct?.ncm || ncm || '8471.30.12');
  }, [dataSimulacao, initialProduct?.ncm, ncm]);

  const [aliquotaCbs, setAliquotaCbs] = useState<number>(
    initialProduct?.tributos_unitarios.aliquota_cbs_pct ?? initialTempRef.cbs.aliquota
  );
  const [aliquotaIbs, setAliquotaIbs] = useState<number>(
    initialProduct?.tributos_unitarios.aliquota_ibs_pct ?? initialTempRef.ibs.aliquotaTotal
  );
  const [aliquotaIpi, setAliquotaIpi] = useState<number>(
    initialProduct?.tributos_unitarios.aliquota_ipi_pct ?? 0.0
  );

  // Feedback states
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copiedSuccess, setCopiedSuccess] = useState(false);
  const [addedToQuoteSuccess, setAddedToQuoteSuccess] = useState(false);

  // Custo líquido calculado
  const custoLiquidoCalculado = useMemo(() => {
    if (custoLiquidoCustom !== '' && !isNaN(Number(custoLiquidoCustom))) {
      return Number(custoLiquidoCustom);
    }
    if (usarCreditoEntrada) {
      const fator = Math.max(0, 1 - creditoEntradaPct / 100);
      return round2(precoCompraBruto * fator);
    }
    return precoCompraBruto;
  }, [precoCompraBruto, usarCreditoEntrada, creditoEntradaPct, custoLiquidoCustom]);

  // Execução do cálculo pelo motor fiscal
  const resultadoCalculado: ProdutoOutput = useMemo(() => {
    const inputSimulacao: SimulacaoInput = {
      sku,
      descricao,
      ncm,
      quantidade_estoque: quantidadeEstoque,
      preco_compra_bruto: precoCompraBruto,
      custo_liquido_unitario: custoLiquidoCalculado,
      modo,
      margem_lucro_desejada_pct: margemDesejadaPct,
      preco_venda_fixo: precoVendaFixo,
      aliquota_cbs_pct: aliquotaCbs,
      aliquota_ibs_pct: aliquotaIbs,
      aliquota_ipi_pct: aliquotaIpi,
    };
    return calcularProdutoFiscal(inputSimulacao);
  }, [
    sku,
    descricao,
    ncm,
    quantidadeEstoque,
    precoCompraBruto,
    custoLiquidoCalculado,
    modo,
    margemDesejadaPct,
    precoVendaFixo,
    aliquotaCbs,
    aliquotaIbs,
    aliquotaIpi,
  ]);

  // Alíquota total
  const aliquotaTotalTributos = round2(aliquotaCbs + aliquotaIbs + aliquotaIpi);

  // Contexto Fiscal do Motor Central (calculateTaxes)
  const [ufOrigem, setUfOrigem] = useState('SP');
  const [ufDestino, setUfDestino] = useState('SP');
  const [isConsumidorFinal, setIsConsumidorFinal] = useState(true);
  const [isContribuinteIcms, setIsContribuinteIcms] = useState(false);
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [syncTaxSuccess, setSyncTaxSuccess] = useState(false);

  // Apuração do Motor Central em tempo real com vigência temporal
  const centralTaxResult: TaxCalculationResult = useMemo(() => {
    return calculateTaxes({
      originState: ufOrigem,
      destinationState: ufDestino,
      ncm,
      operationType: 'VENDA',
      consumerFinal: isConsumidorFinal,
      isContribuinteIcms: isContribuinteIcms,
      currentDate: dataSimulacao,
      values: {
        valorOperacao: resultadoCalculado.precificacao.preco_venda_final,
        quantidade: 1,
      },
    });
  }, [
    ufOrigem,
    ufDestino,
    ncm,
    isConsumidorFinal,
    isContribuinteIcms,
    dataSimulacao,
    resultadoCalculado.precificacao.preco_venda_final,
  ]);

  const handleSyncCentralTaxes = () => {
    if (centralTaxResult.cbs?.aliquota !== null && centralTaxResult.cbs?.aliquota !== undefined) {
      setAliquotaCbs(centralTaxResult.cbs.aliquota);
    }
    if (centralTaxResult.ibs?.aliquota !== null && centralTaxResult.ibs?.aliquota !== undefined) {
      setAliquotaIbs(centralTaxResult.ibs.aliquota);
    }
    if (centralTaxResult.ipi?.aliquota !== null && centralTaxResult.ipi?.aliquota !== undefined) {
      setAliquotaIpi(centralTaxResult.ipi.aliquota);
    }
    setSyncTaxSuccess(true);
    setTimeout(() => setSyncTaxSuccess(false), 2500);
  };

  // Selecionar preset de NCM
  const [selectedCategory, setSelectedCategory] = useState<string>('TODAS');

  const handleSelectNcm = (item: NcmInfo) => {
    setNcm(item.codigo);
    setAliquotaCbs(item.aliquota_cbs_padrao);
    setAliquotaIbs(item.aliquota_ibs_padrao);
    setAliquotaIpi(item.aliquota_ipi_padrao);
    setIsNcmDropdownOpen(false);
    setNcmSearch('');
  };

  // Trata digitação livre no input de NCM (com ou sem ponto)
  const handleNcmChange = (val: string) => {
    setNcm(val);
    const clean = normalizeNcm(val);
    // Se completou 8 dígitos, tenta buscar o catálogo e aplicar alíquotas sugeridas
    if (clean.length === 8) {
      const match = findNcm(clean);
      if (match) {
        setAliquotaCbs(match.aliquota_cbs_padrao);
        setAliquotaIbs(match.aliquota_ibs_padrao);
        setAliquotaIpi(match.aliquota_ipi_padrao);
      }
    }
  };

  // Lista de todas as categorias únicas
  const allCategories = useMemo(() => {
    const cats = new Set<string>();
    NCM_DATABASE.forEach((item) => {
      if (item.categoria) cats.add(item.categoria);
    });
    return Array.from(cats);
  }, []);

  const filteredNcms = useMemo(() => {
    return searchNcms(ncmSearch, selectedCategory);
  }, [ncmSearch, selectedCategory]);

  // Salvar no estoque
  const handleSave = () => {
    onSaveToStock(resultadoCalculado);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  // Adicionar ao orçamento com feedback visual
  const handleAddToQuote = () => {
    onAddToQuote(resultadoCalculado, 1);
    setAddedToQuoteSuccess(true);
    setTimeout(() => setAddedToQuoteSuccess(false), 2500);
  };

  // Copiar resumo
  const handleCopySummary = () => {
    const resumo = gerarResumoExplicativo('SIMULACAO_PRECO', resultadoCalculado);
    navigator.clipboard.writeText(resumo);
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 2000);
  };

  // Decomposição percentual do preço de venda final
  const percentCusto =
    resultadoCalculado.precificacao.preco_venda_final > 0
      ? (resultadoCalculado.custos.custo_liquido_unitario /
          resultadoCalculado.precificacao.preco_venda_final) *
        100
      : 0;
  const percentCbs =
    resultadoCalculado.precificacao.preco_venda_final > 0
      ? (resultadoCalculado.tributos_unitarios.valor_cbs_reais /
          resultadoCalculado.precificacao.preco_venda_final) *
        100
      : 0;
  const percentIbs =
    resultadoCalculado.precificacao.preco_venda_final > 0
      ? (resultadoCalculado.tributos_unitarios.valor_ibs_reais /
          resultadoCalculado.precificacao.preco_venda_final) *
        100
      : 0;
  const percentIpi =
    resultadoCalculado.precificacao.preco_venda_final > 0
      ? (resultadoCalculado.tributos_unitarios.valor_ipi_reais /
          resultadoCalculado.precificacao.preco_venda_final) *
        100
      : 0;
  const percentLucro = resultadoCalculado.precificacao.margem_lucro_real_pct;

  return (
    <div className="space-y-6">
      {/* Top Banner Explicativo de Modo de Precificação */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Simulador Inteligente de Precificação & Impostos
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
              Cálculo com formação de preço (markup por dentro) ou extração de margem por preço fixo,
              incorporando a nova sistemática da Reforma Tributária Brasileira (CBS, IBS e IPI/IS).
            </p>
          </div>

          {/* Toggle Modo A / Modo B */}
          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              id="modo-a-btn"
              onClick={() => setModo('MARGEM_ALVO')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                modo === 'MARGEM_ALVO'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Percent className="h-4 w-4" />
              <span>MODO A (Margem Desejada %)</span>
            </button>
            <button
              id="modo-b-btn"
              onClick={() => setModo('PRECO_FIXO')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                modo === 'PRECO_FIXO'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <DollarSign className="h-4 w-4" />
              <span>MODO B (Preço Fixo R$)</span>
            </button>
          </div>
        </div>

        {/* Dynamic description of the active mode */}
        <div className="mt-4 p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 text-xs sm:text-sm text-slate-700 dark:text-slate-300 flex items-start space-x-2.5">
          <Info className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
          {modo === 'MARGEM_ALVO' ? (
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">
                Fórmula de Formação de Preço (Markup por Dentro):{' '}
              </span>
              <code className="bg-slate-200 dark:bg-slate-900 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-300 font-mono text-xs">
                Preço de Venda = Custo Líquido / [1 - (CBS% + IBS% + IPI% + Margem Lucro%)]
              </code>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Garante que os impostos e a margem de lucro calculada incidam diretamente sobre a receita bruta final.
              </p>
            </div>
          ) : (
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">
                Extração de Margem a partir de Preço Fixo:{' '}
              </span>
              <code className="bg-slate-200 dark:bg-slate-900 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-300 font-mono text-xs">
                Lucro Líquido = Preço Venda - Impostos Incidentes - Custo Líquido | Margem % = (Lucro / Preço) * 100
              </code>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Descubra quanto sobra no caixa após recolher CBS, IBS e IPI/IS para um preço pré-definido pelo mercado.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Grid Principal: Formulário de Entrada & Painel de Resultados */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Coluna Esquerda: Dados de Entrada (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card 1: Identificação & NCM */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2 mb-4">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-xs">
                1
              </span>
              <span>Identificação da Mercadoria & NCM</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Código SKU / Referência
                </label>
                <input
                  id="input-sku"
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="Ex: NOTE-001"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Quantidade em Estoque (Unidades)
                </label>
                <input
                  id="input-quantidade"
                  type="number"
                  min="0"
                  value={quantidadeEstoque}
                  onChange={(e) => setQuantidadeEstoque(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Descrição da Mercadoria
                </label>
                <input
                  id="input-descricao"
                  type="text"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex: Notebook Gamer 15 pol..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              {/* NCM com seletor rápido */}
              <div className="sm:col-span-2 relative">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    NCM (Classificação Fiscal)
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsNcmDropdownOpen(!isNcmDropdownOpen)}
                    className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline flex items-center space-x-1"
                  >
                    <span>Explorar catálogo de NCMs ({NCM_DATABASE.length})</span>
                  </button>
                </div>

                <div className="flex space-x-2">
                  <input
                    id="input-ncm"
                    type="text"
                    value={ncm}
                    onChange={(e) => handleNcmChange(e.target.value)}
                    placeholder="Ex: 84713012 ou 8471.30.12 (com ou sem ponto)"
                    className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setIsNcmDropdownOpen(!isNcmDropdownOpen)}
                    className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center space-x-1"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>Catálogo NCM</span>
                  </button>
                </div>
                <span className="text-[11px] text-slate-400 block mt-1">
                  Digite com ou sem ponto (ex: 84713012). O sistema identifica e sugere as alíquotas oficiais.
                </span>

                {/* Dropdown de NCMs com Filtro por Categoria */}
                {isNcmDropdownOpen && (
                  <div className="absolute left-0 right-0 mt-2 z-20 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 p-3 max-h-80 overflow-y-auto">
                    <input
                      type="text"
                      placeholder="Pesquisar por NCM com/sem ponto ou nome (ex: 84713012, arroz, cerveja)..."
                      value={ncmSearch}
                      onChange={(e) => setNcmSearch(e.target.value)}
                      className="w-full px-3 py-1.5 mb-2 text-xs rounded-md border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden"
                    />

                    {/* Filtro de Categorias */}
                    <div className="flex flex-wrap gap-1 mb-2.5 pb-2 border-b border-slate-200 dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('TODAS')}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                          selectedCategory === 'TODAS'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                        }`}
                      >
                        Todas Categorias ({NCM_DATABASE.length})
                      </button>
                      {allCategories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                            selectedCategory === cat
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-1">
                      {filteredNcms.length === 0 ? (
                        <div className="p-3 text-center text-xs text-slate-500">
                          Nenhum NCM encontrado para o termo pesquisado.
                        </div>
                      ) : (
                        filteredNcms.map((item) => (
                          <button
                            key={item.codigo}
                            type="button"
                            onClick={() => handleSelectNcm(item)}
                            className="w-full text-left p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors flex items-start justify-between text-xs"
                          >
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                  {item.codigo}
                                </span>
                                <span className="text-[10px] font-mono text-slate-400">
                                  ({normalizeNcm(item.codigo)})
                                </span>
                                <span className="text-slate-500 dark:text-slate-400">
                                  • {item.categoria}
                                </span>
                              </div>
                              <div className="text-slate-800 dark:text-slate-200 font-medium">
                                {item.descricao}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                {item.observacao}
                              </div>
                            </div>
                            <div className="text-right shrink-0 ml-2 font-mono font-semibold text-slate-700 dark:text-slate-300">
                              Total: {(item.aliquota_cbs_padrao + item.aliquota_ibs_padrao + item.aliquota_ipi_padrao).toFixed(1)}%
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Custos de Aquisição (Bruto vs Líquido) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2 mb-4">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-xs">
                2
              </span>
              <span>Custos de Entrada e Crédito Tributário</span>
            </h3>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Preço de Compra Bruto (NF-e Fornecedor)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">
                      R$
                    </span>
                    <input
                      id="input-compra-bruto"
                      type="number"
                      step="0.01"
                      min="0"
                      value={precoCompraBruto}
                      onChange={(e) => setPrecoCompraBruto(Number(e.target.value))}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-semibold"
                    />
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Valor total de aquisição constante na nota
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Custo Líquido Unitário Apurado
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                      R$
                    </span>
                    <input
                      id="input-custo-liquido"
                      type="number"
                      step="0.01"
                      min="0"
                      value={custoLiquidoCalculado}
                      onChange={(e) => {
                        const val = e.target.value === '' ? '' : Number(e.target.value);
                        setCustoLiquidoCustom(val);
                      }}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/20 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-bold"
                    />
                  </div>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                    Base utilizada para cálculo da precificação
                  </span>
                </div>
              </div>

              {/* Dedução de Crédito Tributário na Entrada */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <div className="flex items-center justify-between">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={usarCreditoEntrada}
                      onChange={(e) => {
                        setUsarCreditoEntrada(e.target.checked);
                        setCustoLiquidoCustom('');
                      }}
                      className="h-4 w-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                    />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Deduzir Crédito Tributário Recuperável na Entrada (Princípio da Não-Cumulatividade)
                    </span>
                  </label>
                  {usarCreditoEntrada && (
                    <div className="flex items-center space-x-1 text-xs">
                      <span className="text-slate-500">Alíquota Crédito:</span>
                      <input
                        type="number"
                        step="0.1"
                        value={creditoEntradaPct}
                        onChange={(e) => setCreditoEntradaPct(Number(e.target.value))}
                        className="w-16 px-2 py-1 text-right font-mono text-xs rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                      <span className="text-slate-500">%</span>
                    </div>
                  )}
                </div>
                {usarCreditoEntrada && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                    Crédito estimado de {formatCurrencyBRL(precoCompraBruto * (creditoEntradaPct / 100))} (
                    {creditoEntradaPct}%), gerando economia fiscal no custo líquido de entrada.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Card 3: Alíquotas Fiscais (CBS, IBS e IPI/IS) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-xs">
                  3
                </span>
                <span>Alíquotas de Saída (Reforma Tributária)</span>
              </h3>
              <div className="flex items-center space-x-1 text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <span>Carga Total:</span>
                <span>{aliquotaTotalTributos.toFixed(2)}%</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* CBS */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">CBS</span>
                  <span className="text-[10px] text-slate-500 uppercase">Federal</span>
                </div>
                <div className="relative">
                  <input
                    id="input-cbs"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={aliquotaCbs}
                    onChange={(e) => setAliquotaCbs(Number(e.target.value))}
                    className="w-full pr-7 px-3 py-1.5 text-sm font-mono font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                  <span className="absolute right-2.5 top-2 text-xs text-slate-400 font-bold">%</span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  Contribuição Bens & Serviços (Ref: 8,8%)
                </p>
              </div>

              {/* IBS */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">IBS</span>
                  <span className="text-[10px] text-slate-500 uppercase">Estados & Mun.</span>
                </div>
                <div className="relative">
                  <input
                    id="input-ibs"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={aliquotaIbs}
                    onChange={(e) => setAliquotaIbs(Number(e.target.value))}
                    className="w-full pr-7 px-3 py-1.5 text-sm font-mono font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                  <span className="absolute right-2.5 top-2 text-xs text-slate-400 font-bold">%</span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  Imposto Bens & Serviços (Ref: 17,7%)
                </p>
              </div>

              {/* IPI / IS */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">IPI / IS</span>
                  <span className="text-[10px] text-slate-500 uppercase">Ind. / Seletivo</span>
                </div>
                <div className="relative">
                  <input
                    id="input-ipi"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={aliquotaIpi}
                    onChange={(e) => setAliquotaIpi(Number(e.target.value))}
                    className="w-full pr-7 px-3 py-1.5 text-sm font-mono font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                  <span className="absolute right-2.5 top-2 text-xs text-slate-400 font-bold">%</span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  Imposto Produtos Ind. ou Imposto Seletivo
                </p>
              </div>
            </div>
          </div>

          {/* Card 4: Parâmetro do Modo de Precificação */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2 mb-4">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-xs">
                4
              </span>
              <span>
                {modo === 'MARGEM_ALVO'
                  ? 'Definição da Margem de Lucro Alvo (%)'
                  : 'Definição do Preço Fixo de Venda (R$)'}
              </span>
            </h3>

            {modo === 'MARGEM_ALVO' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Percentual de Lucro Líquido Desejado:
                  </label>
                  <span className="text-base font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                    {margemDesejadaPct.toFixed(1)}%
                  </span>
                </div>
                <input
                  id="slider-margem"
                  type="range"
                  min="1"
                  max="60"
                  step="0.5"
                  value={margemDesejadaPct}
                  onChange={(e) => setMargemDesejadaPct(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>5% (Margem Baixa)</span>
                  <span>15% - 25% (Padrão de Mercado)</span>
                  <span>40%+ (Alta Margem)</span>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Preço de Venda Final Estipulado (R$)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">
                    R$
                  </span>
                  <input
                    id="input-preco-fixo"
                    type="number"
                    step="0.01"
                    min="0"
                    value={precoVendaFixo}
                    onChange={(e) => setPrecoVendaFixo(Number(e.target.value))}
                    className="w-full pl-9 pr-3 py-2 text-base font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  O motor irá desmontar todos os tributos incidentes e apurar o lucro líquido real residual.
                </p>
              </div>
            )}
          </div>

          {/* Card 5: Apuração pelo Motor Fiscal Centralizado (EC 132/23 & CONFAZ) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-xs">
                  5
                </span>
                <span>Motor Fiscal Centralizado & Enquadramento</span>
              </h3>
              <div className="flex items-center space-x-1.5">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    centralTaxResult.status === 'REGRA_ENCONTRADA'
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                      : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                  }`}
                >
                  {centralTaxResult.status}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  P{centralTaxResult.priorityApplied}
                </span>
              </div>
            </div>

            {/* Barra de Simulação Temporal (Vigência Reforma Tributária) */}
            <div className="mb-3 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5 text-slate-300 font-semibold">
                  <CalendarClock className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Data da Operação & Vigência Constitucional:</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={dataSimulacao}
                    onChange={(e) => setDataSimulacao(e.target.value)}
                    className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 font-mono text-[11px]"
                  />
                </div>
              </div>

              {/* Botões rápidos por Fase da Reforma */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setDataSimulacao('2026-09-10')}
                  className={`px-2 py-1 rounded-lg border text-left cursor-pointer transition-colors ${
                    dataSimulacao.startsWith('2026')
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                      : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <span className="block font-bold">🟢 2026 (Teste)</span>
                  <span className="text-[10px] text-slate-400">CBS 0,9% • IBS 0,1%</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDataSimulacao('2027-06-01')}
                  className={`px-2 py-1 rounded-lg border text-left cursor-pointer transition-colors ${
                    dataSimulacao.startsWith('2027') || dataSimulacao.startsWith('2028')
                      ? 'bg-blue-500/20 border-blue-500 text-blue-300 font-bold'
                      : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <span className="block font-bold">🔵 2027-2028</span>
                  <span className="text-[10px] text-slate-400">CBS 8,8% • Fim PIS</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDataSimulacao('2029-06-01')}
                  className={`px-2 py-1 rounded-lg border text-left cursor-pointer transition-colors ${
                    parseInt(dataSimulacao.slice(0, 4)) >= 2029 && parseInt(dataSimulacao.slice(0, 4)) <= 2032
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                      : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <span className="block font-bold">🟡 2029-2032</span>
                  <span className="text-[10px] text-slate-400">Transição ICMS/IBS</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDataSimulacao('2033-01-01')}
                  className={`px-2 py-1 rounded-lg border text-left cursor-pointer transition-colors ${
                    parseInt(dataSimulacao.slice(0, 4)) >= 2033
                      ? 'bg-purple-500/20 border-purple-500 text-purple-300 font-bold'
                      : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <span className="block font-bold">🟣 2033+ (Pleno)</span>
                  <span className="text-[10px] text-slate-400">CBS 8,8% • IBS 17,7%</span>
                </button>
              </div>
            </div>

            {/* Seletores de Contexto da Operação */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Origem (UF)
                </label>
                <select
                  value={ufOrigem}
                  onChange={(e) => setUfOrigem(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                >
                  {['SP', 'RJ', 'MG', 'RS', 'PR', 'SC', 'BA', 'PE', 'CE', 'GO', 'DF', 'ES'].map((uf) => (
                    <option key={uf} value={uf}>{uf}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Destino (UF)
                </label>
                <select
                  value={ufDestino}
                  onChange={(e) => setUfDestino(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                >
                  {['SP', 'RJ', 'MG', 'RS', 'PR', 'SC', 'BA', 'PE', 'CE', 'GO', 'DF', 'ES'].map((uf) => (
                    <option key={uf} value={uf}>{uf}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center pt-4">
                <label className="flex items-center space-x-1.5 cursor-pointer text-[11px] text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={isConsumidorFinal}
                    onChange={(e) => setIsConsumidorFinal(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Cons. Final</span>
                </label>
              </div>

              <div className="flex items-center pt-4">
                <label className="flex items-center space-x-1.5 cursor-pointer text-[11px] text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={isContribuinteIcms}
                    onChange={(e) => setIsContribuinteIcms(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Contribuinte</span>
                </label>
              </div>
            </div>

            {/* Informações da Regra Aplicada */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/70 mb-4 text-xs">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {centralTaxResult.ruleName || 'Regra Padrão por NCM / UF'}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  Fonte: {centralTaxResult.source}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {centralTaxResult.isEstimated
                  ? 'Alíquotas de CBS/IBS vigentes para a data selecionada conforme a EC 132/23.'
                  : `Regra com validade ${centralTaxResult.validFrom || 'vigente'} prioritária homologada.`}
              </p>

              {/* Botão de sincronização rápida das alíquotas com os campos de precificação */}
              <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="text-[11px] text-slate-600 dark:text-slate-300">
                  Sugerido: CBS {centralTaxResult.cbs.aliquota ?? 0.9}% • IBS {centralTaxResult.ibs.aliquota ?? 0.1}% • IPI {centralTaxResult.ipi.aliquota ?? 0}%
                </span>
                <button
                  type="button"
                  onClick={handleSyncCentralTaxes}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] flex items-center space-x-1 cursor-pointer transition-colors shadow-xs"
                >
                  {syncTaxSuccess ? (
                    <>
                      <Check className="h-3 w-3" />
                      <span>Alíquotas Sincronizadas!</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3 w-3" />
                      <span>Aplicar Alíquotas</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Painel expansível de Auditoria & Memória de Cálculo */}
            <div>
              <button
                type="button"
                onClick={() => setIsAuditOpen(!isAuditOpen)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors"
              >
                <span className="flex items-center space-x-1.5">
                  <FileText className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Memória de Cálculo & Trilha de Auditoria ({centralTaxResult.explanationSteps.length} etapas)</span>
                </span>
                {isAuditOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>

              {isAuditOpen && (
                <div className="mt-2 space-y-2 max-h-64 overflow-y-auto pr-1">
                  {centralTaxResult.explanationSteps.map((step, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs shadow-2xs"
                    >
                      <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-white text-[11px]">
                        <span>{step.title}</span>
                        <span className="font-mono text-emerald-600 dark:text-emerald-400">{step.valueStr}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{step.detail}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Coluna Direita: Resultados Estruturados do Motor (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Card Principal de Preço & Lucro */}
          <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 p-6 shadow-xl relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-40 h-40 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none"></div>

            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Resultado do Motor Fiscal
              </span>
              <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800/80">
                {modo === 'MARGEM_ALVO' ? 'MODO A (MARKUP)' : 'MODO B (PREÇO FIXO)'}
              </span>
            </div>

            {/* Preço de Venda Final */}
            <div className="mb-6">
              <span className="text-xs text-slate-400 font-medium">Preço de Venda Final Sugerido</span>
              <div className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mt-0.5">
                {formatCurrencyBRL(resultadoCalculado.precificacao.preco_venda_final)}
              </div>
              <div className="flex items-center space-x-3 mt-2 text-xs text-slate-300">
                <span className="flex items-center space-x-1">
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                  <span>
                    Lucro Líq: <strong>{formatCurrencyBRL(resultadoCalculado.precificacao.lucro_unitario_reais)}</strong>
                  </span>
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-emerald-400 font-semibold font-mono">
                  Margem Real: {formatPercent(resultadoCalculado.precificacao.margem_lucro_real_pct)}
                </span>
              </div>
            </div>

            {/* Barra de decomposição visual */}
            <div className="mb-6">
              <div className="text-[11px] text-slate-400 mb-1.5 flex justify-between">
                <span>Composição da Receita Bruta (100%)</span>
                <span>Preço Unitário</span>
              </div>
              <div className="h-4 w-full bg-slate-800 rounded-full overflow-hidden flex shadow-inner">
                <div
                  style={{ width: `${Math.max(0, percentCusto)}%` }}
                  className="bg-sky-500 h-full transition-all"
                  title={`Custo Líquido: ${formatPercent(percentCusto)}`}
                />
                <div
                  style={{ width: `${Math.max(0, percentCbs)}%` }}
                  className="bg-amber-500 h-full transition-all"
                  title={`CBS: ${formatPercent(percentCbs)}`}
                />
                <div
                  style={{ width: `${Math.max(0, percentIbs)}%` }}
                  className="bg-indigo-500 h-full transition-all"
                  title={`IBS: ${formatPercent(percentIbs)}`}
                />
                <div
                  style={{ width: `${Math.max(0, percentIpi)}%` }}
                  className="bg-purple-500 h-full transition-all"
                  title={`IPI: ${formatPercent(percentIpi)}`}
                />
                <div
                  style={{ width: `${Math.max(0, percentLucro)}%` }}
                  className="bg-emerald-500 h-full transition-all"
                  title={`Lucro Líquido: ${formatPercent(percentLucro)}`}
                />
              </div>

              {/* Legenda colorida */}
              <div className="flex flex-wrap gap-2 text-[10px] mt-2 text-slate-300">
                <span className="flex items-center space-x-1">
                  <span className="h-2 w-2 rounded-full bg-sky-500"></span>
                  <span>Custo ({percentCusto.toFixed(1)}%)</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                  <span>CBS ({percentCbs.toFixed(1)}%)</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span className="h-2 w-2 rounded-full bg-indigo-500"></span>
                  <span>IBS ({percentIbs.toFixed(1)}%)</span>
                </span>
                {aliquotaIpi > 0 && (
                  <span className="flex items-center space-x-1">
                    <span className="h-2 w-2 rounded-full bg-purple-500"></span>
                    <span>IPI ({percentIpi.toFixed(1)}%)</span>
                  </span>
                )}
                <span className="flex items-center space-x-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                  <span className="font-bold text-emerald-400">Lucro ({percentLucro.toFixed(1)}%)</span>
                </span>
              </div>
            </div>

            {/* Detalhamento tributário unitário */}
            <div className="border-t border-slate-800 pt-4 space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-slate-300">
                <span>Custo Líquido Unitário:</span>
                <span className="font-mono font-semibold">
                  {formatCurrencyBRL(resultadoCalculado.custos.custo_liquido_unitario)}
                </span>
              </div>

              <div className="flex justify-between items-center text-amber-300/90">
                <span className="flex items-center space-x-1">
                  <span>CBS ({resultadoCalculado.tributos_unitarios.aliquota_cbs_pct}%):</span>
                </span>
                <span className="font-mono font-semibold">
                  {formatCurrencyBRL(resultadoCalculado.tributos_unitarios.valor_cbs_reais)}
                </span>
              </div>

              <div className="flex justify-between items-center text-indigo-300/90">
                <span>IBS ({resultadoCalculado.tributos_unitarios.aliquota_ibs_pct}%):</span>
                <span className="font-mono font-semibold">
                  {formatCurrencyBRL(resultadoCalculado.tributos_unitarios.valor_ibs_reais)}
                </span>
              </div>

              <div className="flex justify-between items-center text-purple-300/90">
                <span>IPI / Seletivo ({resultadoCalculado.tributos_unitarios.aliquota_ipi_pct}%):</span>
                <span className="font-mono font-semibold">
                  {formatCurrencyBRL(resultadoCalculado.tributos_unitarios.valor_ipi_reais)}
                </span>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-800 font-bold text-slate-200">
                <span>Total de Impostos Unitários:</span>
                <span className="font-mono text-emerald-400">
                  {formatCurrencyBRL(resultadoCalculado.tributos_unitarios.total_impostos_reais)} (
                  {aliquotaTotalTributos.toFixed(1)}%)
                </span>
              </div>
            </div>
          </div>

          {/* Card de Visão de Estoque Consolidada */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center space-x-1.5">
                <Boxes className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Visão do Lote em Estoque ({quantidadeEstoque} un.)</span>
              </h4>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <div className="text-slate-500 dark:text-slate-400">Custo Bruto Total</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white font-mono mt-0.5">
                  {formatCurrencyBRL(resultadoCalculado.visao_estoque_consolidada.valor_total_custo_bruto)}
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <div className="text-slate-500 dark:text-slate-400">Custo Líquido Total</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white font-mono mt-0.5">
                  {formatCurrencyBRL(resultadoCalculado.visao_estoque_consolidada.valor_total_custo_liquido)}
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <div className="text-slate-500 dark:text-slate-400">Faturamento Previsto</div>
                <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                  {formatCurrencyBRL(resultadoCalculado.visao_estoque_consolidada.faturamento_estimado_total)}
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <div className="text-slate-500 dark:text-slate-400">Lucro Total Estimado</div>
                <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                  {formatCurrencyBRL(resultadoCalculado.visao_estoque_consolidada.lucro_total_estimado)}
                </div>
              </div>
            </div>
          </div>

          {/* Ações Rápidas */}
          <div className="space-y-2.5">
            <button
              id="salvar-estoque-btn"
              onClick={handleSave}
              className="w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-md transition-all active:scale-[0.99]"
            >
              {savedSuccess ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Salvo no Estoque com Sucesso!</span>
                </>
              ) : (
                <>
                  <Boxes className="h-4 w-4" />
                  <span>Salvar / Atualizar no Estoque</span>
                </>
              )}
            </button>

            <button
              id="add-orcamento-btn"
              onClick={handleAddToQuote}
              className={`w-full flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-xl font-medium text-xs border transition-colors cursor-pointer ${
                addedToQuoteSuccess
                  ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700'
                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700'
              }`}
            >
              {addedToQuoteSuccess ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                    Adicionado ao Orçamento com Sucesso!
                  </span>
                </>
              ) : (
                <>
                  <PlusCircle className="h-4 w-4 text-emerald-500" />
                  <span>Adicionar ao Orçamento</span>
                </>
              )}
            </button>

            <button
              onClick={handleCopySummary}
              className="w-full text-center text-xs text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 py-1 transition-colors flex items-center justify-center space-x-1"
            >
              {copiedSuccess ? (
                <span className="text-emerald-500 font-semibold">Resumo explicativo copiado!</span>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copiar Resumo Explicativo em Texto</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
