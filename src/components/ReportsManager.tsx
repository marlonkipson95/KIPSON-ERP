import React, { useState, useMemo, useEffect } from 'react';
import { ProdutoOutput, Sale, StockMovement, Customer, Supplier } from '../types';
import { storageService } from '../services/storageService';
import { formatCurrencyBRL, formatPercent } from '../utils/calculator';
import {
  FileSpreadsheet,
  Clock,
  Package,
  TrendingUp,
  AlertTriangle,
  Download,
  Filter,
  Calendar,
  DollarSign,
  Layers,
  Search,
} from 'lucide-react';

interface ReportsManagerProps {
  products: ProdutoOutput[];
  onNavigateToProduct?: (sku: string) => void;
  initialTab?: 'IDLE_STOCK' | 'SALES' | 'INVENTORY' | 'MOVEMENTS';
}

export const ReportsManager: React.FC<ReportsManagerProps> = ({
  products,
  onNavigateToProduct,
  initialTab,
}) => {
  const [activeReportTab, setActiveReportTab] = useState<'IDLE_STOCK' | 'SALES' | 'INVENTORY' | 'MOVEMENTS'>(
    initialTab || 'IDLE_STOCK'
  );
  const [idleDaysThreshold, setIdleDaysThreshold] = useState<number>(30);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (initialTab) {
      setActiveReportTab(initialTab);
    }
  }, [initialTab]);

  const sales: Sale[] = useMemo(() => storageService.loadSales(), []);
  const movements: StockMovement[] = useMemo(() => storageService.loadStockMovements(), []);

  // 1. Relatório de Produtos sem Giro / Dias sem Movimento
  const idleStockReport = useMemo(() => {
    const now = new Date().getTime();

    return products.map((p) => {
      // Busca a movimentação mais recente deste produto
      const prodMovements = movements.filter((m) => m.productId === p.sku);
      let lastDate = p.lastNfeDate ? new Date(p.lastNfeDate).getTime() : 0;

      prodMovements.forEach((m) => {
        const t = new Date(m.movementDate).getTime();
        if (t > lastDate) lastDate = t;
      });

      // Se não há movimentação, usa a data padrão (ex: 60 dias atrás)
      const daysWithoutMovement = lastDate > 0
        ? Math.floor((now - lastDate) / (1000 * 60 * 60 * 24))
        : 60;

      const idleCost = (p.quantidade_estoque || 0) * (p.custos?.custo_liquido_unitario || 0);
      const idlePotentialRevenue = (p.quantidade_estoque || 0) * (p.precificacao?.preco_venda_final || 0);

      return {
        ...p,
        daysWithoutMovement,
        idleCost,
        idlePotentialRevenue,
      };
    }).filter((p) => p.daysWithoutMovement >= idleDaysThreshold && (p.quantidade_estoque || 0) > 0);
  }, [products, movements, idleDaysThreshold]);

  const totalCapitalParado = idleStockReport.reduce((acc, p) => acc + (p.idleCost || 0), 0);
  const totalFaturamentoParado = idleStockReport.reduce((acc, p) => acc + (p.idlePotentialRevenue || 0), 0);

  // 2. Relatório de Vendas Consolidado
  const totalSalesRevenue = sales.reduce((acc, s) => acc + (s.valorTotal || 0), 0);
  const totalSalesProfit = sales.reduce((acc, s) => acc + (s.lucroTotal || 0), 0);

  // 3. Relatório de Inventário Total
  const totalInventoryCost = products.reduce(
    (acc, p) => acc + (p.quantidade_estoque || 0) * (p.custos?.custo_liquido_unitario || 0),
    0
  );
  const totalInventoryPotential = products.reduce(
    (acc, p) => acc + (p.quantidade_estoque || 0) * (p.precificacao?.preco_venda_final || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <FileSpreadsheet className="w-6 h-6 text-emerald-500" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Central de Relatórios Gerenciais & Estoque Parado
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Análises analíticas de giro, capital imobilizado, histórico de saídas e inventário físico.
          </p>
        </div>

        {/* Abas do Módulo de Relatórios */}
        <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl overflow-x-auto max-w-full">
          <button
            onClick={() => setActiveReportTab('IDLE_STOCK')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeReportTab === 'IDLE_STOCK'
                ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Itens sem Movimento
          </button>
          <button
            onClick={() => setActiveReportTab('SALES')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeReportTab === 'SALES'
                ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Vendas & Lucro
          </button>
          <button
            onClick={() => setActiveReportTab('INVENTORY')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeReportTab === 'INVENTORY'
                ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Inventário Físico
          </button>
          <button
            onClick={() => setActiveReportTab('MOVEMENTS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeReportTab === 'MOVEMENTS'
                ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Extrato de Movimentações
          </button>
        </div>
      </div>

      {/* ABA 1: PRODUTOS SEM MOVIMENTO / CAPITAL PARADO */}
      {activeReportTab === 'IDLE_STOCK' && (
        <div className="space-y-4">
          {/* Barra de Filtro de Dias */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-amber-500" />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Filtrar por Dias sem Movimentação:
              </span>
              <div className="flex items-center space-x-1">
                {[7, 30, 60, 90, 180, 365].map((dias) => (
                  <button
                    key={dias}
                    onClick={() => setIdleDaysThreshold(dias)}
                    className={`px-2.5 py-1 text-xs rounded-lg font-bold transition-all cursor-pointer ${
                      idleDaysThreshold === dias
                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                    }`}
                  >
                    {dias}d
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center space-x-4 text-xs">
              <div>
                <span className="text-slate-400">Capital Imobilizado: </span>
                <strong className="text-rose-600 dark:text-rose-400 font-mono text-sm">
                  {formatCurrencyBRL(totalCapitalParado)}
                </strong>
              </div>
              <div>
                <span className="text-slate-400">Faturamento em Risco: </span>
                <strong className="text-slate-900 dark:text-white font-mono text-sm">
                  {formatCurrencyBRL(totalFaturamentoParado)}
                </strong>
              </div>
            </div>
          </div>

          {/* Tabela de Produtos sem Movimento */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Produtos sem saída há pelo menos {idleDaysThreshold} dias ({idleStockReport.length} encontrados)
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">SKU</th>
                    <th className="py-2.5 px-3">Descrição do Produto</th>
                    <th className="py-2.5 px-3">Marca / Grupo</th>
                    <th className="py-2.5 px-3 text-center">Estoque Físico</th>
                    <th className="py-2.5 px-3 text-center">Dias sem Movimento</th>
                    <th className="py-2.5 px-3 text-right">Custo Unitário</th>
                    <th className="py-2.5 px-3 text-right">Capital Parado (Custo)</th>
                    <th className="py-2.5 px-3 text-right">Preço Venda</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {idleStockReport.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        Nenhum produto sem movimento há mais de {idleDaysThreshold} dias! Excelente giro de estoque.
                      </td>
                    </tr>
                  ) : (
                    idleStockReport.map((p) => (
                      <tr key={p.sku} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900 dark:text-white">
                          {p.sku}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                          {p.descricao}
                        </td>
                        <td className="py-2.5 px-3 text-slate-500">
                          {p.brandName || p.groupName || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold font-mono">
                          {p.quantidade_estoque} un
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-200">
                            {p.daysWithoutMovement} dias
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600 dark:text-slate-400">
                          {formatCurrencyBRL(p.custos?.custo_liquido_unitario ?? 0)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-black text-rose-600 dark:text-rose-400">
                          {formatCurrencyBRL(p.idleCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-emerald-600 font-bold">
                          {formatCurrencyBRL(p.precificacao?.preco_venda_final ?? 0)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: VENDAS & LUCRO */}
      {activeReportTab === 'SALES' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Relatório Geral de Vendas ({sales.length} transações)
            </h3>
            <div className="flex items-center space-x-4 text-xs">
              <div>
                Total Faturado: <strong className="text-slate-900 dark:text-white font-mono">{formatCurrencyBRL(totalSalesRevenue)}</strong>
              </div>
              <div>
                Lucro Acumulado: <strong className="text-emerald-600 font-mono">{formatCurrencyBRL(totalSalesProfit)}</strong>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase font-semibold">
                <tr>
                  <th className="py-2.5 px-3"># Venda</th>
                  <th className="py-2.5 px-3">Data / Hora</th>
                  <th className="py-2.5 px-3">Cliente</th>
                  <th className="py-2.5 px-3">Origem</th>
                  <th className="py-2.5 px-3 text-center">Itens</th>
                  <th className="py-2.5 px-3 text-right">Subtotal</th>
                  <th className="py-2.5 px-3 text-right">Tributos CBS/IBS</th>
                  <th className="py-2.5 px-3 text-right">Valor Total</th>
                  <th className="py-2.5 px-3 text-right">Lucro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sales.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      Nenhuma venda registrada até o momento.
                    </td>
                  </tr>
                ) : (
                  sales.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-3 font-bold font-mono">#{s.numero}</td>
                      <td className="py-2.5 px-3 text-slate-500 font-mono">
                        {s.dataHora ? s.dataHora.slice(0, 16).replace('T', ' ') : '-'}
                      </td>
                      <td className="py-2.5 px-3 font-semibold">{s.clienteNome || 'Consumidor Final'}</td>
                      <td className="py-2.5 px-3">
                        {s.convertedFromQuotationId ? (
                          <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 font-mono text-[10px]">
                            Orç. {s.convertedFromQuotationId}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[10px]">Direta PDV</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold">{(s.itens || []).length}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatCurrencyBRL(s.subtotal || 0)}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-amber-600">{formatCurrencyBRL(s.totalTributos || 0)}</td>
                      <td className="py-2.5 px-3 text-right font-black font-mono text-slate-900 dark:text-white">{formatCurrencyBRL(s.valorTotal || 0)}</td>
                      <td className="py-2.5 px-3 text-right font-black font-mono text-emerald-600">{formatCurrencyBRL(s.lucroTotal || 0)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 3: INVENTÁRIO FÍSICO */}
      {activeReportTab === 'INVENTORY' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Posição Geral de Inventário ({products.length} itens cadastrados)
            </h3>
            <div className="flex items-center space-x-4 text-xs">
              <div>Custo Total: <strong className="text-slate-900 dark:text-white font-mono">{formatCurrencyBRL(totalInventoryCost)}</strong></div>
              <div>Potencial Venda: <strong className="text-emerald-600 font-mono">{formatCurrencyBRL(totalInventoryPotential)}</strong></div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase font-semibold">
                <tr>
                  <th className="py-2.5 px-3">SKU / ID</th>
                  <th className="py-2.5 px-3">Descrição</th>
                  <th className="py-2.5 px-3">NCM</th>
                  <th className="py-2.5 px-3 text-center">Físico</th>
                  <th className="py-2.5 px-3 text-right">Custo Un.</th>
                  <th className="py-2.5 px-3 text-right">Custo Total</th>
                  <th className="py-2.5 px-3 text-right">Preço Venda</th>
                  <th className="py-2.5 px-3 text-right">Faturamento Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {products.map((p) => {
                  const custoUnit = p.custos?.custo_liquido_unitario ?? 0;
                  const precoVenda = p.precificacao?.preco_venda_final ?? 0;
                  const custoTotal = (p.quantidade_estoque || 0) * custoUnit;
                  const fatTotal = (p.quantidade_estoque || 0) * precoVenda;
                  return (
                    <tr key={p.sku} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-3 font-mono">
                        <div className="font-bold text-slate-900 dark:text-white">{p.sku}</div>
                        <div className="text-[10px] text-slate-400">ID: #{p.idProduto || p.id || p.sku}</div>
                      </td>
                      <td className="py-2.5 px-3 font-semibold">{p.descricao}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-500">{p.ncm}</td>
                      <td className="py-2.5 px-3 text-center font-bold font-mono">{p.quantidade_estoque} un</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatCurrencyBRL(custoUnit)}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">{formatCurrencyBRL(custoTotal)}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-600 font-bold">{formatCurrencyBRL(precoVenda)}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-black text-emerald-600">{formatCurrencyBRL(fatTotal)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 4: EXTRATO DE MOVIMENTAÇÕES */}
      {activeReportTab === 'MOVEMENTS' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Extrato Geral de Movimentações de Estoque ({movements.length})
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Data / Hora</th>
                  <th className="py-2.5 px-3">Tipo</th>
                  <th className="py-2.5 px-3">Produto</th>
                  <th className="py-2.5 px-3 text-center">Qtd.</th>
                  <th className="py-2.5 px-3 text-right">Custo Un.</th>
                  <th className="py-2.5 px-3">Origem / Referência</th>
                  <th className="py-2.5 px-3">Observação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {movements.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      Nenhuma movimentação de estoque registrada até o momento.
                    </td>
                  </tr>
                ) : (
                  movements.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-3 font-mono text-slate-500">{m.movementDate.slice(0, 16).replace('T', ' ')}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            m.movementType === 'ENTRADA_NFE' || m.movementType === 'ENTRADA_MANUAL' || m.movementType === 'ENTRADA_BONIFICACAO'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                          }`}
                        >
                          {m.movementType}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">{m.productDescription}</div>
                        <div className="text-[10px] text-slate-400 font-mono">SKU: {m.productId}</div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold font-mono">{m.quantity} un</td>
                      <td className="py-2.5 px-3 text-right font-mono">{formatCurrencyBRL(m.unitCost)}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-500">
                        {m.nfeAccessKey ? `NF-e: ${m.nfeNumber || m.nfeAccessKey.slice(0, 10)}...` : m.saleNumber ? `Venda #${m.saleNumber}` : m.source}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">{m.notes || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
