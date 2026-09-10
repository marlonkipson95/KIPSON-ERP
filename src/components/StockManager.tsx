import React, { useState, useMemo } from 'react';
import {
  ProdutoOutput,
  RelatorioConsolidadoEstoque,
  TaxCalculationResult,
  StockMovement,
  MovementType,
} from '../types';
import { formatCurrencyBRL, formatPercent, round2 } from '../utils/calculator';
import { calculateTaxes } from '../utils/taxEngine';
import { storageService } from '../services/storageService';
import { ProductDetailModal } from './ProductDetailModal';
import {
  Package,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Edit3,
  FileSpreadsheet,
  Download,
  AlertCircle,
  TrendingUp,
  Layers,
  ArrowUpDown,
  PlusCircle,
  MinusCircle,
  Scale,
  X,
  FileText,
  ShieldCheck,
  History,
  Truck,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Eye,
  Tag,
  FolderTree,
} from 'lucide-react';

interface StockManagerProps {
  products: ProdutoOutput[];
  onEditProduct: (produto: ProdutoOutput) => void;
  onDeleteProduct: (sku: string) => void;
  onUpdateStockQuantity: (sku: string, newQuantity: number) => void;
  onAddToQuote: (produto: ProdutoOutput, quantity: number) => void;
  onAddNewClick: () => void;
}

export const StockManager: React.FC<StockManagerProps> = ({
  products,
  onEditProduct,
  onDeleteProduct,
  onUpdateStockQuantity,
  onAddToQuote,
  onAddNewClick,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRegime, setFilterRegime] = useState<'ALL' | 'STANDARD' | 'REDUCED' | 'ZERO' | 'SELECTIVE'>('ALL');
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [selectedBrand, setSelectedBrand] = useState<string>('ALL');
  const [selectedStockStatus, setSelectedStockStatus] = useState<'ALL' | 'CRITICO' | 'ZERADO' | 'NEGATIVO' | 'POSITIVO'>('ALL');
  const [sortBy, setSortBy] = useState<'sku' | 'estoque' | 'lucro' | 'preco'>('estoque');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedProductForDetail, setSelectedProductForDetail] = useState<ProdutoOutput | null>(null);
  const [selectedProductForDiagnosis, setSelectedProductForDiagnosis] = useState<ProdutoOutput | null>(null);
  const [selectedProductForMovements, setSelectedProductForMovements] = useState<ProdutoOutput | null>(null);
  const [selectedProductForAdjust, setSelectedProductForAdjust] = useState<ProdutoOutput | null>(null);
  const [adjustType, setAdjustType] = useState<MovementType>('ENTRADA_MANUAL');
  const [adjustQty, setAdjustQty] = useState<number>(1);
  const [adjustNotes, setAdjustNotes] = useState<string>('');

  // Grupos e Marcas para filtros
  const availableGroups = useMemo(() => storageService.loadProductGroups(), []);
  const availableBrands = useMemo(() => storageService.loadBrands(), []);

  // Movimentações do produto selecionado
  const productMovements = useMemo<StockMovement[]>(() => {
    if (!selectedProductForMovements) return [];
    return storageService.loadStockMovementsByProduct(selectedProductForMovements.sku);
  }, [selectedProductForMovements]);

  // Salvar ajuste manual de estoque
  const handleSaveManualAdjust = () => {
    if (!selectedProductForAdjust || adjustQty <= 0) return;

    const isExit =
      adjustType === 'SAIDA_AJUSTE' ||
      adjustType === 'PERDA_AVARIA' ||
      adjustType === 'SAIDA_VENDA';

    const newQty = isExit
      ? Math.max(0, selectedProductForAdjust.quantidade_estoque - adjustQty)
      : selectedProductForAdjust.quantidade_estoque + adjustQty;

    // 1. Atualiza quantidade no sistema pai
    onUpdateStockQuantity(selectedProductForAdjust.sku, newQty);

    // 2. Registra a movimentação
    const nowIso = new Date().toISOString();
    const movement: StockMovement = {
      id: `MOV-MANUAL-${Date.now()}`,
      productId: selectedProductForAdjust.sku,
      productDescription: selectedProductForAdjust.descricao,
      quantity: adjustQty,
      unitCost: selectedProductForAdjust.custos.custo_liquido_unitario,
      totalCost: selectedProductForAdjust.custos.custo_liquido_unitario * adjustQty,
      movementDate: nowIso,
      movementType: adjustType,
      source: 'MANUAL',
      user: 'Gestor de Estoque',
      notes: adjustNotes.trim() || `Ajuste manual de estoque (${adjustType}).`,
    };
    storageService.saveStockMovement(movement);

    // Limpa modal
    setSelectedProductForAdjust(null);
    setAdjustQty(1);
    setAdjustNotes('');
  };

  // Apuração de diagnóstico fiscal detalhado para o produto selecionado
  const diagnosisTaxResult: TaxCalculationResult | null = useMemo(() => {
    if (!selectedProductForDiagnosis) return null;
    return calculateTaxes({
      originState: 'SP',
      destinationState: 'SP',
      ncm: selectedProductForDiagnosis.ncm,
      operationType: 'VENDA',
      consumerFinal: true,
      isContribuinteIcms: false,
      values: {
        valorOperacao: selectedProductForDiagnosis.precificacao?.preco_venda_final ?? 0,
        quantidade: 1,
      },
    });
  }, [selectedProductForDiagnosis]);

  // Cálculos consolidados do estoque total
  const consolidadoEstoque = useMemo<RelatorioConsolidadoEstoque>(() => {
    const totalItens = products.length;
    const totalUnidades = products.reduce((acc, p) => acc + p.quantidade_estoque, 0);
    const custoBrutoTotal = round2(
      products.reduce((acc, p) => acc + p.visao_estoque_consolidada.valor_total_custo_bruto, 0)
    );
    const custoLiquidoTotal = round2(
      products.reduce((acc, p) => acc + p.visao_estoque_consolidada.valor_total_custo_liquido, 0)
    );
    const faturamentoTotal = round2(
      products.reduce((acc, p) => acc + p.visao_estoque_consolidada.faturamento_estimado_total, 0)
    );
    const lucroTotal = round2(
      products.reduce((acc, p) => acc + p.visao_estoque_consolidada.lucro_total_estimado, 0)
    );

    return {
      total_itens_cadastrados: totalItens,
      total_unidades_estoque: totalUnidades,
      valor_total_estoque_bruto: custoBrutoTotal,
      valor_total_estoque_liquido: custoLiquidoTotal,
      faturamento_potencial_total: faturamentoTotal,
      lucro_potencial_total: lucroTotal,
    };
  }, [products]);

  // Filtragem e ordenação
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        const prodId = (p.id || '').toLowerCase();
        const prodIdNum = (p.idProduto || '').toLowerCase();
        const term = searchTerm.toLowerCase();
        const matchesSearch =
          prodId.includes(term) ||
          prodIdNum.includes(term) ||
          p.sku.toLowerCase().includes(term) ||
          p.descricao.toLowerCase().includes(term) ||
          p.ncm.includes(searchTerm) ||
          (p.codigoBarras ? p.codigoBarras.includes(searchTerm) : false);

        if (!matchesSearch) return false;

        // Filtro combinado de Grupo
        if (selectedGroup !== 'ALL') {
          const matchGrp = p.groupId === selectedGroup || p.groupName === selectedGroup;
          if (!matchGrp) return false;
        }

        // Filtro combinado de Marca
        if (selectedBrand !== 'ALL') {
          const matchBrd = p.brandId === selectedBrand || p.brandName === selectedBrand;
          if (!matchBrd) return false;
        }

        // Filtro combinado de Situação de Estoque
        if (selectedStockStatus === 'CRITICO') {
          if (p.quantidade_estoque > (p.estoqueMinimo || 5) || p.quantidade_estoque <= 0) return false;
        } else if (selectedStockStatus === 'ZERADO') {
          if (p.quantidade_estoque !== 0) return false;
        } else if (selectedStockStatus === 'NEGATIVO') {
          if (p.quantidade_estoque >= 0) return false;
        } else if (selectedStockStatus === 'POSITIVO') {
          if (p.quantidade_estoque <= 0) return false;
        }

        const totalTax =
          p.tributos_unitarios.aliquota_cbs_pct +
          p.tributos_unitarios.aliquota_ibs_pct +
          p.tributos_unitarios.aliquota_ipi_pct;

        if (filterRegime === 'ZERO') return totalTax === 0;
        if (filterRegime === 'REDUCED') return totalTax > 0 && totalTax < 20;
        if (filterRegime === 'SELECTIVE') return p.tributos_unitarios.aliquota_ipi_pct > 0;
        if (filterRegime === 'STANDARD') return totalTax >= 20 && p.tributos_unitarios.aliquota_ipi_pct === 0;

        return true;
      })
      .sort((a, b) => {
        let compare = 0;
        if (sortBy === 'sku') {
          compare = a.sku.localeCompare(b.sku);
        } else if (sortBy === 'estoque') {
          compare = a.quantidade_estoque - b.quantidade_estoque;
        } else if (sortBy === 'lucro') {
          compare =
            (a.visao_estoque_consolidada?.lucro_total_estimado ?? 0) -
            (b.visao_estoque_consolidada?.lucro_total_estimado ?? 0);
        } else if (sortBy === 'preco') {
          compare = (a.precificacao?.preco_venda_final ?? 0) - (b.precificacao?.preco_venda_final ?? 0);
        }
        return sortOrder === 'desc' ? -compare : compare;
      });
  }, [products, searchTerm, filterRegime, sortBy, sortOrder]);

  return (
    <div className="space-y-6">
      {/* Top Banner de Métricas Consolidadas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Total em Estoque Físico</span>
            <Package className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
            {consolidadoEstoque.total_unidades_estoque} <span className="text-xs font-normal text-slate-400">un.</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {consolidadoEstoque.total_itens_cadastrados} SKUs cadastrados
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Custo Total do Estoque</span>
            <Layers className="h-4 w-4 text-sky-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white font-mono">
            {formatCurrencyBRL(consolidadoEstoque.valor_total_estoque_liquido)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Bruto NF: {formatCurrencyBRL(consolidadoEstoque.valor_total_estoque_bruto)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Faturamento Potencial</span>
            <TrendingUp className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white font-mono">
            {formatCurrencyBRL(consolidadoEstoque.faturamento_potencial_total)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Valor de venda final projetado
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs bg-gradient-to-br from-emerald-500/5 to-teal-500/10">
          <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 font-medium mb-1">
            <span>Lucro Líquido Projetado</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
            {formatCurrencyBRL(consolidadoEstoque.lucro_potencial_total)}
          </div>
          <div className="text-xs text-emerald-700/80 dark:text-emerald-500 mt-1">
            {consolidadoEstoque.faturamento_potencial_total > 0
              ? formatPercent((consolidadoEstoque.lucro_potencial_total / consolidadoEstoque.faturamento_potencial_total) * 100)
              : '0.0%'} de margem média
          </div>
        </div>
      </div>

      {/* Barra de Filtros e Ações */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            id="search-estoque"
            type="text"
            placeholder="Buscar por SKU, descrição ou NCM..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          {/* Filtro Grupo */}
          <select
            id="filtro-grupo"
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden"
          >
            <option value="ALL">Todos os Grupos</option>
            {availableGroups.map((g) => (
              <option key={g.id} value={g.nome}>{g.nome}</option>
            ))}
          </select>

          {/* Filtro Marca */}
          <select
            id="filtro-marca"
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden"
          >
            <option value="ALL">Todas as Marcas</option>
            {availableBrands.map((b) => (
              <option key={b.id} value={b.nome}>{b.nome}</option>
            ))}
          </select>

          {/* Filtro Status Estoque */}
          <select
            id="filtro-status-estoque"
            value={selectedStockStatus}
            onChange={(e) => setSelectedStockStatus(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden font-medium"
          >
            <option value="ALL">Qualquer Nível de Estoque</option>
            <option value="CRITICO">Estoque Baixo / Crítico (&le; 5)</option>
            <option value="ZERADO">Estoque Zerado (0)</option>
            <option value="NEGATIVO">Estoque Negativo (&lt; 0)</option>
            <option value="POSITIVO">Com Estoque Positivo (&gt; 0)</option>
          </select>

          {/* Filtro Regime */}
          <select
            id="filtro-regime"
            value={filterRegime}
            onChange={(e) => setFilterRegime(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden"
          >
            <option value="ALL">Todos os Regimes Fiscais</option>
            <option value="STANDARD">Padrão IVA Dual (26,5%)</option>
            <option value="REDUCED">Redução 60% (10,6%)</option>
            <option value="ZERO">Isento / Cesta Básica (0%)</option>
            <option value="SELECTIVE">Com Imposto Seletivo</option>
          </select>

          {/* Ordenar */}
          <select
            id="sort-estoque"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden"
          >
            <option value="estoque">Ordenar por Qtd Estoque</option>
            <option value="lucro">Ordenar por Lucro Total</option>
            <option value="preco">Ordenar por Preço Venda</option>
            <option value="sku">Ordenar por SKU</option>
          </select>

          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            title="Alternar ordem ascendente / descendente"
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
          >
            <ArrowUpDown className="h-4 w-4" />
          </button>

          {/* Novo Produto */}
          <button
            id="add-new-product-btn"
            onClick={onAddNewClick}
            className="flex items-center space-x-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Novo Produto</span>
          </button>
        </div>
      </div>

      {/* Tabela de Mercadorias em Estoque */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3.5 px-4">Mercadoria / SKU</th>
                <th className="py-3.5 px-3">NCM</th>
                <th className="py-3.5 px-3 text-center">Qtd Estoque</th>
                <th className="py-3.5 px-3 text-right">Custo Líq. (Un)</th>
                <th className="py-3.5 px-3 text-right">Preço Venda</th>
                <th className="py-3.5 px-3 text-center">Tributos (CBS+IBS+IPI)</th>
                <th className="py-3.5 px-3 text-right">Lucro Unit.</th>
                <th className="py-3.5 px-3 text-right">Lucro Total</th>
                <th className="py-3.5 px-4 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    Nenhum produto encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((prod) => {
                  const aliqTotal = round2(
                    prod.tributos_unitarios.aliquota_cbs_pct +
                    prod.tributos_unitarios.aliquota_ibs_pct +
                    prod.tributos_unitarios.aliquota_ipi_pct
                  );
                  return (
                    <tr
                      key={prod.sku}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2">
                          <div
                            onClick={() => setSelectedProductForDetail(prod)}
                            className="font-bold text-slate-900 dark:text-white hover:text-teal-500 cursor-pointer transition-colors"
                            title="Clique para ver Detalhes 360° do Produto"
                          >
                            {prod.descricao}
                          </div>
                          {prod.brandName && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-rose-500/10 text-rose-500 border border-rose-500/20 font-semibold">
                              {prod.brandName}
                            </span>
                          )}
                          {prod.nfeOriginNumber && (
                            <span
                              title={`Origem: NF-e ${prod.nfeOriginNumber} de ${prod.supplierName || 'Fornecedor'} (${prod.lastNfeDate?.slice(0, 10)})`}
                              className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                            >
                              <Truck className="h-3 w-3" />
                              <span>NF-e #{prod.nfeOriginNumber}</span>
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 flex items-center space-x-2 mt-0.5">
                          <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                            ID: #{prod.idProduto || prod.id || prod.sku}
                          </span>
                          <span>•</span>
                          <span>SKU: {prod.sku}</span>
                          {prod.supplierName && (
                            <>
                              <span>•</span>
                              <span className="truncate max-w-[140px]" title={prod.supplierName}>
                                {prod.supplierName}
                              </span>
                            </>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-mono bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                          {prod.ncm}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center justify-center space-x-1.5">
                          <button
                            onClick={() =>
                              onUpdateStockQuantity(
                                prod.sku,
                                Math.max(0, prod.quantidade_estoque - 1)
                              )
                            }
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
                          >
                            <MinusCircle className="h-3.5 w-3.5" />
                          </button>
                          <span
                            className={`font-mono font-bold px-2 py-0.5 rounded text-xs ${
                              prod.quantidade_estoque <= 5
                                ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {prod.quantidade_estoque}
                          </span>
                          <button
                            onClick={() =>
                              onUpdateStockQuantity(prod.sku, prod.quantidade_estoque + 1)
                            }
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right font-mono text-slate-700 dark:text-slate-300">
                        {formatCurrencyBRL(prod.custos?.custo_liquido_unitario ?? 0)}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {formatCurrencyBRL(prod.precificacao?.preco_venda_final ?? 0)}
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold ${
                            aliqTotal === 0
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                              : aliqTotal < 20
                              ? 'bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300'
                              : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300'
                          }`}
                        >
                          {aliqTotal.toFixed(1)}% (
                          {formatCurrencyBRL(prod.tributos_unitarios?.total_impostos_reais ?? 0)})
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-mono">
                        <div className="font-bold text-emerald-600 dark:text-emerald-400">
                          {formatCurrencyBRL(prod.precificacao?.lucro_unitario_reais ?? 0)}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {formatPercent(prod.precificacao?.margem_lucro_real_pct ?? 0)}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {formatCurrencyBRL(
                          prod.visao_estoque_consolidada?.lucro_total_estimado ?? 0
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center space-x-1">
                          <button
                            title="Ver Detalhes 360° do Produto (Estoque, Compras, Vendas)"
                            onClick={() => setSelectedProductForDetail(prod)}
                            className="p-1.5 text-teal-600 hover:text-white hover:bg-teal-600 dark:text-teal-400 rounded-lg transition-colors cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          <button
                            title="Histórico de Movimentações de Estoque"
                            onClick={() => setSelectedProductForMovements(prod)}
                            className="p-1.5 text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                          >
                            <History className="h-3.5 w-3.5" />
                          </button>

                          <button
                            title="Ajuste Manual de Estoque"
                            onClick={() => {
                              setSelectedProductForAdjust(prod);
                              setAdjustQty(1);
                              setAdjustType('ENTRADA_MANUAL');
                              setAdjustNotes('');
                            }}
                            className="p-1.5 text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                          </button>

                          <button
                            title="Diagnóstico Fiscal do Motor Central (Regras & Tributos)"
                            onClick={() => setSelectedProductForDiagnosis(prod)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                          >
                            <Scale className="h-3.5 w-3.5" />
                          </button>

                          <button
                            title="Editar no Simulador de Precificação"
                            onClick={() => onEditProduct(prod)}
                            className="p-1.5 text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>

                          <button
                            title="Adicionar ao Orçamento"
                            onClick={() => onAddToQuote(prod, 1)}
                            className="p-1.5 text-slate-500 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            <FileSpreadsheet className="h-3.5 w-3.5" />
                          </button>

                          <button
                            title="Excluir Produto"
                            onClick={() => {
                              if (window.confirm(`Tem certeza que deseja excluir o produto "${prod.descricao}" (SKU: ${prod.sku}) do estoque? Esta ação não pode ser desfeita.`)) {
                                onDeleteProduct(prod.sku);
                              }
                            }}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Diagnóstico Fiscal do Motor Central */}
      {selectedProductForDiagnosis && diagnosisTaxResult && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProductForDiagnosis(null);
          }}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400">
                  <Scale className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Diagnóstico Fiscal: {selectedProductForDiagnosis.descricao}
                  </h3>
                  <div className="text-xs text-slate-500 flex items-center space-x-2">
                    <span>SKU: {selectedProductForDiagnosis.sku}</span>
                    <span>•</span>
                    <span className="font-mono font-semibold">NCM: {selectedProductForDiagnosis.ncm}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedProductForDiagnosis(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Cabeçalho da regra aplicada */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 text-xs flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-900 dark:text-white">
                  {diagnosisTaxResult.ruleName || 'Regra Base Homologada'}
                </span>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Fonte: {diagnosisTaxResult.source} • Prioridade P{diagnosisTaxResult.priorityApplied}
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  diagnosisTaxResult.status === 'REGRA_ENCONTRADA'
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                }`}
              >
                {diagnosisTaxResult.status}
              </span>
            </div>

            {/* Grid de tributos apurados */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-500 font-sans">ICMS Próprio</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatCurrencyBRL(diagnosisTaxResult.icms.valor)} ({diagnosisTaxResult.icms.aliquota ?? 0}%)
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-500 font-sans">ICMS-ST</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatCurrencyBRL(diagnosisTaxResult.icmsSt.valor)}
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300">
                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-sans">CBS (Federal)</div>
                <div className="font-bold mt-0.5">
                  {formatCurrencyBRL(diagnosisTaxResult.cbs.valor)} ({diagnosisTaxResult.cbs.aliquota}%)
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300">
                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-sans">IBS (Subnacional)</div>
                <div className="font-bold mt-0.5">
                  {formatCurrencyBRL(diagnosisTaxResult.ibs.valor)} ({diagnosisTaxResult.ibs.aliquota}%)
                </div>
              </div>
            </div>

            {/* Trilha de passos explicativos */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                <FileText className="h-3.5 w-3.5 text-emerald-600" />
                <span>Memória de Cálculo e Amparo Legal</span>
              </h4>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {diagnosisTaxResult.explanationSteps.map((step, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-xs"
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-200 text-[11px]">
                      <span>{step.title}</span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400">{step.valueStr}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{step.detail}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedProductForDiagnosis(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer"
              >
                Fechar Diagnóstico
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Histórico de Movimentações do Produto */}
      {selectedProductForMovements && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProductForMovements(null);
          }}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400">
                  <History className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Histórico de Movimentações: {selectedProductForMovements.descricao}
                  </h3>
                  <div className="text-xs text-slate-500 flex items-center space-x-2">
                    <span>SKU: {selectedProductForMovements.sku}</span>
                    <span>•</span>
                    <span>Saldo Físico Atual: <strong>{selectedProductForMovements.quantidade_estoque} un</strong></span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedProductForMovements(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Lista de Movimentações */}
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {productMovements.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Nenhuma movimentação avulsa registrada para este item ainda.
                </div>
              ) : (
                productMovements.map((mov) => {
                  const isEntry =
                    mov.movementType === 'ENTRADA_NFE' ||
                    mov.movementType === 'ENTRADA_MANUAL' ||
                    mov.movementType === 'ENTRADA_BONIFICACAO' ||
                    mov.movementType === 'ENTRADA_DEVOLUCAO';
                  return (
                    <div
                      key={mov.id}
                      className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-xs flex items-center justify-between"
                    >
                      <div className="flex items-start space-x-2.5">
                        <div
                          className={`p-1.5 rounded-lg mt-0.5 ${
                            isEntry
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {isEntry ? (
                            <ArrowDownRight className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {mov.movementType}
                            </span>
                            {mov.nfeNumber && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-200 dark:bg-slate-700 font-mono">
                                NF-e #{mov.nfeNumber}
                              </span>
                            )}
                            {mov.saleNumber && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 font-mono">
                                Venda #{mov.saleNumber}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">{mov.notes}</p>
                          <div className="text-[10px] text-slate-400 mt-1">
                            {mov.movementDate?.replace('T', ' ').slice(0, 16)} • Por: {mov.user || 'Sistema'}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div
                          className={`font-mono font-black text-sm ${
                            isEntry
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {isEntry ? `+${mov.quantity}` : `-${mov.quantity}`} un
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {formatCurrencyBRL(mov.unitCost)} /un
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedProductForMovements(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Ajuste Manual de Estoque */}
      {selectedProductForAdjust && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProductForAdjust(null);
          }}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400">
                  <SlidersHorizontal className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Ajuste Manual de Estoque
                  </h3>
                  <div className="text-xs text-slate-500">
                    {selectedProductForAdjust.descricao} (SKU: {selectedProductForAdjust.sku})
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedProductForAdjust(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tipo de Movimentação
                </label>
                <select
                  value={adjustType}
                  onChange={(e) => setAdjustType(e.target.value as MovementType)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-medium"
                >
                  <option value="ENTRADA_MANUAL">Entrada Manual (+)</option>
                  <option value="SAIDA_AJUSTE">Saída por Ajuste / Acerto (-)</option>
                  <option value="PERDA_AVARIA">Perda / Avaria / Vencimento (-)</option>
                  <option value="INVENTARIO_BALANCO">Inventário / Balanço Físico (+)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Quantidade a Movimentar
                </label>
                <input
                  type="number"
                  min="1"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Motivo / Justificativa
                </label>
                <input
                  type="text"
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                  placeholder="Ex: Contagem física anual, produto quebrado, etc."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl"
                />
              </div>

              {/* Preview do Saldo */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <span className="text-slate-500">Saldo Atual:</span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                  {selectedProductForAdjust.quantidade_estoque} un
                </span>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex justify-between items-center font-bold">
                <span className="text-emerald-800 dark:text-emerald-300">Novo Saldo Projetado:</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-200 text-sm">
                  {adjustType === 'SAIDA_AJUSTE' || adjustType === 'PERDA_AVARIA'
                    ? Math.max(0, selectedProductForAdjust.quantidade_estoque - adjustQty)
                    : selectedProductForAdjust.quantidade_estoque + adjustQty}{' '}
                  un
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
              <button
                onClick={() => setSelectedProductForAdjust(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveManualAdjust}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
              >
                Confirmar Ajuste
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Detalhes 360° do Produto */}
      <ProductDetailModal
        product={selectedProductForDetail}
        isOpen={!!selectedProductForDetail}
        onClose={() => setSelectedProductForDetail(null)}
        onAddToQuote={onAddToQuote}
      />
    </div>
  );
};
