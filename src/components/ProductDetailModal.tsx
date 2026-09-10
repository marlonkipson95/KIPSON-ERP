import React, { useMemo } from 'react';
import { ProdutoOutput, StockMovement, Sale } from '../types';
import { storageService } from '../services/storageService';
import { formatCurrencyBRL, formatPercent, round2 } from '../utils/calculator';
import {
  Package,
  X,
  Building,
  Tag,
  FolderTree,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  Truck,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  Clock,
  RotateCw,
  CheckCircle2,
  FileSpreadsheet,
} from 'lucide-react';

interface ProductDetailModalProps {
  product: ProdutoOutput | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToQuote?: (product: ProdutoOutput, quantity: number) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  isOpen,
  onClose,
  onAddToQuote,
}) => {
  if (!isOpen || !product) return null;

  // Carrega movimentações e vendas do storage real
  const movements = useMemo<StockMovement[]>(() => {
    return storageService.loadStockMovementsByProduct(product.sku);
  }, [product.sku]);

  const sales = useMemo<Sale[]>(() => {
    return storageService.loadSales();
  }, []);

  // Análise de Compras Reais
  const purchaseStats = useMemo(() => {
    const entryMovements = movements.filter(
      (m) => m.movementType === 'ENTRADA_NFE' || m.movementType === 'ENTRADA_MANUAL' || m.quantity > 0
    );

    if (entryMovements.length === 0) {
      return {
        totalEntries: 0,
        lastEntryDate: product.lastNfeDate || null,
        lastSupplier: product.supplierName || product.fornecedorNome || 'Não registrado',
        lastCost: product.custos?.preco_compra_bruto ?? 0,
        avgCost: product.custos?.custo_liquido_unitario ?? 0,
        maxCost: product.custos?.preco_compra_bruto ?? 0,
        minCost: product.custos?.preco_compra_bruto ?? 0,
        lastNfeKey: product.nfeOriginKey || product.ultimaNfeChave,
      };
    }

    const costs = entryMovements.map((m) => m.unitCost).filter((c) => c > 0);
    const maxCost = costs.length > 0 ? Math.max(...costs) : (product.custos?.preco_compra_bruto ?? 0);
    const minCost = costs.length > 0 ? Math.min(...costs) : (product.custos?.preco_compra_bruto ?? 0);
    const sumCost = costs.reduce((acc, c) => acc + c, 0);
    const avgCost = costs.length > 0 ? round2(sumCost / costs.length) : (product.custos?.custo_liquido_unitario ?? 0);

    const sortedByDate = [...entryMovements].sort(
      (a, b) => new Date(b.movementDate).getTime() - new Date(a.movementDate).getTime()
    );
    const lastEntry = sortedByDate[0];

    return {
      totalEntries: entryMovements.length,
      lastEntryDate: lastEntry.movementDate,
      lastSupplier: product.supplierName || product.fornecedorNome || (lastEntry.notes?.includes('Fornecedor') ? lastEntry.notes : 'Fornecedor padrão'),
      lastCost: lastEntry.unitCost || (product.custos?.preco_compra_bruto ?? 0),
      avgCost,
      maxCost,
      minCost,
      lastNfeKey: lastEntry.nfeAccessKey || product.nfeOriginKey || product.ultimaNfeChave,
    };
  }, [movements, product]);

  // Análise de Vendas Reais
  const salesStats = useMemo(() => {
    let totalQtySold = 0;
    let totalRevenue = 0;
    let totalProfit = 0;
    let lastSaleDate: string | null = null;

    sales.forEach((sale) => {
      const item = sale.itens.find((it) => it.sku === product.sku);
      if (item) {
        totalQtySold += item.quantidade;
        totalRevenue += item.subtotal;
        totalProfit += item.lucroItem;
        if (!lastSaleDate || new Date(sale.dataHora) > new Date(lastSaleDate)) {
          lastSaleDate = sale.dataHora;
        }
      }
    });

    const avgSalePrice = totalQtySold > 0 ? round2(totalRevenue / totalQtySold) : (product.precificacao?.preco_venda_final ?? 0);
    const avgMarginPct = totalRevenue > 0 ? round2((totalProfit / totalRevenue) * 100) : (product.precificacao?.margem_lucro_real_pct ?? 0);

    return {
      totalQtySold,
      totalRevenue,
      totalProfit,
      lastSaleDate,
      avgSalePrice,
      avgMarginPct,
    };
  }, [sales, product]);

  // Indicadores de Giro e Dias de Estoque
  const indicators = useMemo(() => {
    const estoqueAtual = product.quantidade_estoque || 0;
    const custoUnitario = product.custos?.custo_liquido_unitario ?? 0;
    const capitalParado = round2(estoqueAtual * custoUnitario);

    // Giro de estoque (Vendas totais / Estoque atual)
    const giro = estoqueAtual > 0 ? round2(salesStats.totalQtySold / estoqueAtual) : 0;

    // Dias sem movimentação
    let diasSemMovimentacao = 0;
    const ultimasDatas: number[] = [];
    if (salesStats.lastSaleDate) ultimasDatas.push(new Date(salesStats.lastSaleDate).getTime());
    if (purchaseStats.lastEntryDate) ultimasDatas.push(new Date(purchaseStats.lastEntryDate).getTime());

    if (ultimasDatas.length > 0) {
      const maisRecente = Math.max(...ultimasDatas);
      const diffMs = Date.now() - maisRecente;
      diasSemMovimentacao = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
    } else {
      diasSemMovimentacao = 45; // baseline padrão
    }

    const isParado = diasSemMovimentacao >= 30;
    const isCritico = estoqueAtual <= (product.estoqueMinimo || 5);

    return {
      capitalParado,
      giro,
      diasSemMovimentacao,
      isParado,
      isCritico,
    };
  }, [product, salesStats, purchaseStats]);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden my-6 flex flex-col max-h-[90vh]">
        
        {/* Cabeçalho do Drawer/Modal */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between bg-slate-50 dark:bg-slate-800/60 shrink-0">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold border border-emerald-500/20 shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  {product.descricao}
                </h3>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                  SKU: {product.sku}
                </span>
                {product.brandName && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 font-semibold border border-rose-500/20">
                    {product.brandName}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Visão detalhada 360° do produto: cadastro, estoque, compras, vendas e indicadores
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conteúdo com scroll */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">

          {/* Cards de Destaque / KPIs Rápidos */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-500 block">Estoque Físico</span>
              <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">
                {product.quantidade_estoque} un
              </div>
              <span className={`text-[10px] font-semibold mt-0.5 inline-block ${
                indicators.isCritico ? 'text-rose-400' : 'text-emerald-400'
              }`}>
                {indicators.isCritico ? 'Abaixo do Mínimo' : 'Nível Normal'}
              </span>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-500 block">Preço de Venda</span>
              <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                {formatCurrencyBRL(product.precificacao?.preco_venda_final ?? 0)}
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 inline-block">
                Margem: {formatPercent(product.precificacao?.margem_lucro_real_pct ?? 0)}
              </span>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-500 block">Capital em Estoque</span>
              <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">
                {formatCurrencyBRL(indicators.capitalParado)}
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 inline-block">
                Custo: {formatCurrencyBRL(product.custos?.custo_liquido_unitario ?? 0)}/un
              </span>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-500 block">Dias sem Movimento</span>
              <div className={`text-xl font-bold font-mono mt-1 ${
                indicators.isParado ? 'text-amber-500' : 'text-slate-900 dark:text-white'
              }`}>
                {indicators.diasSemMovimentacao} dias
              </div>
              <span className={`text-[10px] font-semibold mt-0.5 inline-block ${
                indicators.isParado ? 'text-amber-400' : 'text-slate-400'
              }`}>
                {indicators.isParado ? 'Mercadoria Parada' : 'Giro Ativo'}
              </span>
            </div>
          </div>

          {/* 1. IDENTIFICAÇÃO & CLASSIFICAÇÃO */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <Tag className="w-4 h-4 text-emerald-500" />
              <span>Identificação Cadastral & Fiscal</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <span className="text-slate-400 block text-[11px]">Código de Barras</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                  {product.codigoBarras || 'Não cadastrado'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">NCM</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                  {product.ncm}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Grupo / Categoria</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {product.groupName || 'Geral'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Marca / Fabricante</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {product.brandName || product.fabricante || 'Fabricante padrão'}
                </span>
              </div>
            </div>
          </div>

          {/* 2. HISTÓRICO DE COMPRAS X VENDAS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Bloco Compras */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Truck className="w-4 h-4 text-amber-500" />
                <span>Histórico de Compras</span>
              </h4>
              <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Última Compra:</span>
                  <span className="font-semibold">
                    {purchaseStats.lastEntryDate ? new Date(purchaseStats.lastEntryDate).toLocaleDateString('pt-BR') : 'Sem registro'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Último Fornecedor:</span>
                  <span className="font-medium truncate max-w-[180px]">{purchaseStats.lastSupplier}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Último Custo Bruto:</span>
                  <span className="font-mono font-semibold">{formatCurrencyBRL(purchaseStats.lastCost)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Custo Médio Ponderado:</span>
                  <span className="font-mono font-bold text-amber-400">{formatCurrencyBRL(purchaseStats.avgCost)}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500">Menor Custo / Maior Custo:</span>
                  <span className="font-mono">{formatCurrencyBRL(purchaseStats.minCost)} / {formatCurrencyBRL(purchaseStats.maxCost)}</span>
                </div>
              </div>
            </div>

            {/* Bloco Vendas */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <ShoppingCart className="w-4 h-4 text-emerald-500" />
                <span>Histórico de Vendas</span>
              </h4>
              <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Última Venda:</span>
                  <span className="font-semibold">
                    {salesStats.lastSaleDate ? new Date(salesStats.lastSaleDate).toLocaleDateString('pt-BR') : 'Sem registro'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Quantidade Vendida:</span>
                  <span className="font-mono font-bold text-emerald-400">{salesStats.totalQtySold} un</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Faturamento Acumulado:</span>
                  <span className="font-mono font-semibold">{formatCurrencyBRL(salesStats.totalRevenue)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Lucro Total Gerado:</span>
                  <span className="font-mono font-bold text-emerald-400">{formatCurrencyBRL(salesStats.totalProfit)}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500">Margem Média Efetiva:</span>
                  <span className="font-mono">{formatPercent(salesStats.avgMarginPct)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. EXTRATO DE MOVIMENTAÇÕES DE ESTOQUE */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <RotateCw className="w-4 h-4 text-cyan-500" />
              <span>Extrato de Movimentações (Rastreabilidade)</span>
            </h4>
            <div className="bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-500 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">Data/Hora</th>
                    <th className="py-2.5 px-3">Tipo</th>
                    <th className="py-2.5 px-3 text-right">Qtd</th>
                    <th className="py-2.5 px-3 text-right">Custo Unit</th>
                    <th className="py-2.5 px-3">Origem / Nota</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {movements.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-slate-400">
                        Nenhuma movimentação registrada para este item.
                      </td>
                    </tr>
                  ) : (
                    movements.slice(0, 8).map((mov) => {
                      const isExit = mov.quantity < 0 || mov.movementType === 'SAIDA_VENDA' || mov.movementType === 'SAIDA_AJUSTE';
                      return (
                        <tr key={mov.id} className="hover:bg-slate-100/50 dark:hover:bg-slate-800/60">
                          <td className="py-2 px-3 text-slate-400 font-mono">
                            {new Date(mov.movementDate).toLocaleDateString('pt-BR')}
                          </td>
                          <td className="py-2 px-3">
                            <span className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold ${
                              isExit ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'
                            }`}>
                              {isExit ? <ArrowDownRight className="w-3 h-3 mr-0.5" /> : <ArrowUpRight className="w-3 h-3 mr-0.5" />}
                              {mov.movementType}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold">
                            {Math.abs(mov.quantity)} un
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-400">
                            {formatCurrencyBRL(mov.unitCost)}
                          </td>
                          <td className="py-2 px-3 text-slate-400 truncate max-w-[160px]">
                            {mov.nfeAccessKey ? `NF-e ...${mov.nfeAccessKey.slice(-8)}` : mov.notes || mov.source}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Rodapé com Ações */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 shrink-0">
          <div className="text-slate-500 text-xs">
            SKU Ativo: <strong className="font-mono text-slate-800 dark:text-slate-200">{product.sku}</strong>
          </div>

          <div className="flex items-center space-x-2">
            {onAddToQuote && (
              <button
                onClick={() => {
                  onAddToQuote(product, 1);
                  onClose();
                }}
                className="flex items-center space-x-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Adicionar ao Orçamento</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-200 font-semibold"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
