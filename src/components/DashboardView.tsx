import React, { useMemo } from 'react';
import { ProdutoOutput, Sale, OrcamentoDetalhado, StockMovement } from '../types';
import { storageService } from '../services/storageService';
import { formatCurrencyBRL, formatPercent } from '../utils/calculator';
import {
  DollarSign,
  TrendingUp,
  ShoppingCart,
  FileText,
  AlertTriangle,
  Package,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle,
  Building2,
  Calendar,
  Layers,
  Percent,
} from 'lucide-react';

interface DashboardViewProps {
  products: ProdutoOutput[];
  onNavigate: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ products, onNavigate }) => {
  const sales: Sale[] = useMemo(() => storageService.loadSales(), []);
  const quotesHistory: OrcamentoDetalhado[] = useMemo(() => storageService.loadQuotesHistory(), []);
  const movements: StockMovement[] = useMemo(() => storageService.loadStockMovements(), []);

  // 1. Métricas de Vendas Reais (Exclui estritamente Orçamentos)
  const totalSalesRevenue = useMemo(
    () => sales.reduce((acc, s) => acc + (s.valorTotal || 0), 0),
    [sales]
  );
  const totalSalesProfit = useMemo(
    () => sales.reduce((acc, s) => acc + (s.lucroTotal || 0), 0),
    [sales]
  );
  const totalSalesCost = useMemo(
    () => sales.reduce((acc, s) => acc + (s.custoTotal || 0), 0),
    [sales]
  );
  const totalSalesTaxes = useMemo(
    () => sales.reduce((acc, s) => acc + (s.totalTributos || 0), 0),
    [sales]
  );
  const ticketMedio = sales.length > 0 ? totalSalesRevenue / sales.length : 0;
  const margemLucroEfetivaPct = totalSalesRevenue > 0 ? (totalSalesProfit / totalSalesRevenue) * 100 : 0;

  // 2. Métricas de Orçamentos (Simulações não fiscais)
  const openQuotes = quotesHistory.filter(
    (q) => !q.status || q.status === 'ABERTO' || q.status === 'ENVIADO'
  );
  const approvedQuotes = quotesHistory.filter(
    (q) => q.status === 'APROVADO' || q.status === 'CONVERTIDO_EM_VENDA'
  );
  const convertedQuotes = quotesHistory.filter((q) => q.status === 'CONVERTIDO_EM_VENDA');
  const quoteConversionRate =
    quotesHistory.length > 0 ? (convertedQuotes.length / quotesHistory.length) * 100 : 0;
  const pipelineValue = openQuotes.reduce((acc, q) => acc + (q.valor_total_geral || 0), 0);

  // 3. Métricas de Estoque
  const totalStockUnits = products.reduce((acc, p) => acc + (p.quantidade_estoque || 0), 0);
  const totalInventoryCost = products.reduce(
    (acc, p) => acc + (p.quantidade_estoque || 0) * (p.custos?.custo_liquido_unitario || 0),
    0
  );
  const totalPotentialRevenue = products.reduce(
    (acc, p) => acc + (p.quantidade_estoque || 0) * (p.precificacao?.preco_venda_final || 0),
    0
  );
  const criticalStockProducts = products.filter(
    (p) => (p.quantidade_estoque || 0) <= (p.estoqueMinimo ?? 5) && (p.quantidade_estoque || 0) > 0
  );
  const zeroStockProducts = products.filter((p) => (p.quantidade_estoque || 0) === 0);

  // 4. Últimas Vendas
  const recentSales = sales.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Banner de Identificação e Contexto */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white p-6 rounded-2xl shadow-xl border border-slate-700/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              Painel Geral de Desempenho & Inteligência Fiscal
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            Visão consolidada em tempo real de vendas reais faturadas, saúde do estoque físico e pipeline de orçamentos fiscais.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => onNavigate('sales')}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md cursor-pointer transition-colors"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Ponto de Vendas (PDV)</span>
          </button>
          <button
            onClick={() => onNavigate('quote')}
            className="px-3.5 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md cursor-pointer transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>Novo Orçamento</span>
          </button>
        </div>
      </div>

      {/* Grid Principal de Indicadores-Chave (KPIs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Faturamento Real */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Faturamento Real (Vendas)
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {formatCurrencyBRL(totalSalesRevenue)}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 flex items-center space-x-1">
              <span>{sales.length} venda(s) realizada(s)</span>
              <span>•</span>
              <span className="text-emerald-600 font-semibold">Exclui orçamentos</span>
            </div>
          </div>
        </div>

        {/* KPI 2: Lucro Operacional Líquido */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Lucro Real Apurado
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {formatCurrencyBRL(totalSalesProfit)}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 flex items-center space-x-1">
              <span>Margem efetiva: </span>
              <span className="font-bold text-indigo-600 font-mono">
                {formatPercent(margemLucroEfetivaPct)}
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3: Ticket Médio */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Ticket Médio por Venda
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
              <Percent className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {formatCurrencyBRL(ticketMedio)}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Tributos arrecadados: {formatCurrencyBRL(totalSalesTaxes)}
            </div>
          </div>
        </div>

        {/* KPI 4: Orçamentos & Conversão */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Pipeline de Orçamentos
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {formatCurrencyBRL(pipelineValue)}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 flex items-center space-x-1">
              <span>{openQuotes.length} em aberto</span>
              <span>•</span>
              <span className="text-purple-600 font-semibold font-mono">
                {formatPercent(quoteConversionRate)} conv.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Segunda Linha: Estoque Consolidado & Alertas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card de Estoque Físico */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center space-x-2">
              <Package className="w-5 h-5 text-emerald-500" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Patrimônio em Estoque Físico
              </h3>
            </div>
            <button
              onClick={() => onNavigate('stock')}
              className="text-xs text-emerald-600 hover:underline font-semibold"
            >
              Ver Estoque
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Produtos Cadastrados:</span>
              <span className="font-bold text-slate-900 dark:text-white">{products.length} itens</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Total de Unidades Físicas:</span>
              <span className="font-bold text-slate-900 dark:text-white font-mono">{totalStockUnits} un</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Custo Total de Aquisição:</span>
              <span className="font-bold text-slate-900 dark:text-white font-mono">
                {formatCurrencyBRL(totalInventoryCost)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400 font-semibold">Potencial de Venda:</span>
              <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono text-sm">
                {formatCurrencyBRL(totalPotentialRevenue)}
              </span>
            </div>
          </div>
        </div>

        {/* Card de Alertas de Reposição (Estoque Crítico ou Zerado) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Alertas de Reposição ({criticalStockProducts.length + zeroStockProducts.length})
              </h3>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-bold">
              Atenção
            </span>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1 divide-y divide-slate-100 dark:divide-slate-800">
            {criticalStockProducts.length === 0 && zeroStockProducts.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                Todos os produtos estão com níveis normais de estoque.
              </div>
            ) : (
              <>
                {zeroStockProducts.map((p) => (
                  <div key={p.sku} className="pt-2 flex items-center justify-between text-xs">
                    <div className="truncate max-w-[70%]">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">
                        {p.descricao}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">SKU: {p.sku}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold text-[10px]">
                      ZERADO
                    </span>
                  </div>
                ))}
                {criticalStockProducts.map((p) => (
                  <div key={p.sku} className="pt-2 flex items-center justify-between text-xs">
                    <div className="truncate max-w-[70%]">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">
                        {p.descricao}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        SKU: {p.sku} • Mínimo: {p.estoqueMinimo ?? 5}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold text-[10px]">
                      {p.quantidade_estoque} un
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

        {/* Card de Resumo Tributário da Reforma */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center space-x-2">
              <Layers className="w-5 h-5 text-indigo-500" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Reforma Tributária (IVA Dual)
              </h3>
            </div>
            <button
              onClick={() => onNavigate('fiscal_rules')}
              className="text-xs text-indigo-600 hover:underline font-semibold"
            >
              Regras Fiscais
            </button>
          </div>

          <div className="space-y-2 text-xs">
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 flex items-center justify-between">
              <div>
                <span className="font-bold text-amber-900 dark:text-amber-300">CBS Federal</span>
                <p className="text-[10px] text-amber-700 dark:text-amber-400">Substitui PIS e COFINS</p>
              </div>
              <span className="font-mono font-black text-amber-900 dark:text-amber-200">8,80%</span>
            </div>

            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/40 flex items-center justify-between">
              <div>
                <span className="font-bold text-indigo-900 dark:text-indigo-300">IBS Subnacional</span>
                <p className="text-[10px] text-indigo-700 dark:text-indigo-400">Substitui ICMS e ISS</p>
              </div>
              <span className="font-mono font-black text-indigo-900 dark:text-indigo-200">17,70%</span>
            </div>

            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/40 flex items-center justify-between">
              <div>
                <span className="font-bold text-purple-900 dark:text-purple-300">IPI / Imposto Seletivo</span>
                <p className="text-[10px] text-purple-700 dark:text-purple-400">Industrialização e Desestímulo</p>
              </div>
              <span className="font-mono font-black text-purple-900 dark:text-purple-200">0% a 5%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Terceira Linha: Últimas Vendas Realizadas */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center space-x-2">
            <Clock className="w-5 h-5 text-emerald-500" />
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Últimas Vendas Faturadas ({sales.length})
            </h3>
          </div>
          <button
            onClick={() => onNavigate('sales')}
            className="text-xs text-emerald-600 hover:underline font-bold"
          >
            Ver Histórico Completo
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-semibold">
              <tr>
                <th className="py-2.5 px-3"># Venda</th>
                <th className="py-2.5 px-3">Data / Hora</th>
                <th className="py-2.5 px-3">Cliente</th>
                <th className="py-2.5 px-3">Pagamento</th>
                <th className="py-2.5 px-3 text-right">Valor Total</th>
                <th className="py-2.5 px-3 text-right">Lucro</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentSales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-400">
                    Nenhuma venda realizada ainda.
                  </td>
                </tr>
              ) : (
                recentSales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                      #{s.numero}
                      {s.convertedFromQuotationId && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 text-[10px]">
                          Orç. {s.convertedFromQuotationId}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 font-mono">
                      {s.dataHora ? s.dataHora.slice(0, 16).replace('T', ' ') : '-'}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-200">
                      {s.clienteNome}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
                        {s.formaPagamento}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-black font-mono text-slate-900 dark:text-white">
                      {formatCurrencyBRL(s.valorTotal)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      {formatCurrencyBRL(s.lucroTotal)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                        Estoque Baixado
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
