import React, { useState, useMemo } from 'react';
import {
  ProdutoOutput,
  Sale,
  SaleItem,
  FormaPagamento,
  StockMovement,
  FiscalDocument,
  CertificateConfig,
  TaxAuditLog,
} from '../types';
import { storageService } from '../services/storageService';
import { formatCurrencyBRL } from '../utils/calculator';
import { DEFAULT_PIX_KEY } from '../utils/pixPayload';
import { getTemporalTaxReference } from '../utils/taxTemporalEngine';
import {
  ShoppingCart,
  Plus,
  Trash2,
  Search,
  CheckCircle2,
  Printer,
  CreditCard,
  QrCode,
  DollarSign,
  FileText,
  Clock,
  ArrowRight,
  Package,
  AlertTriangle,
  Receipt,
  X,
  Copy,
  Check,
  Percent,
  User,
} from 'lucide-react';
import { Customer } from '../types';

interface SalesManagerProps {
  products: ProdutoOutput[];
  onStockUpdated: () => void;
  onNavigateToStock?: () => void;
}

export const SalesManager: React.FC<SalesManagerProps> = ({
  products,
  onStockUpdated,
  onNavigateToStock,
}) => {
  // Modo de visualização: 'NOVA_VENDA' ou 'HISTORICO'
  const [viewMode, setViewMode] = useState<'NOVA_VENDA' | 'HISTORICO'>('NOVA_VENDA');

  // Vendas salvas
  const [sales, setSales] = useState<Sale[]>(() => {
    try {
      return storageService.loadSales();
    } catch {
      return [];
    }
  });

  // Clientes disponíveis para seleção rápida
  const [customers] = useState<Customer[]>(() => {
    try {
      return storageService.loadCustomers();
    } catch {
      return [];
    }
  });

  // Estado da Venda em Andamento
  const [cartItems, setCartItems] = useState<SaleItem[]>([]);
  const [clienteNome, setClienteNome] = useState('');
  const [clienteCpfCnpj, setClienteCpfCnpj] = useState('');
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('PIX');
  const [observacoes, setObservacoes] = useState('');

  // Busca e Seleção de Produto
  const [searchProductTerm, setSearchProductTerm] = useState('');
  const [selectedProductToAdd, setSelectedProductToAdd] = useState<ProdutoOutput | null>(null);
  const [quantityToAdd, setQuantityToAdd] = useState<number>(1);
  const [descontoToAdd, setDescontoToAdd] = useState<number>(0);

  // Modais
  const [saleCompletedModal, setSaleCompletedModal] = useState<Sale | null>(null);
  const [selectedSaleToPrint, setSelectedSaleToPrint] = useState<Sale | null>(null);
  const [receiptFormat, setReceiptFormat] = useState<'80mm' | '58mm' | 'A4'>('80mm');
  const [copiedPix, setCopiedPix] = useState(false);

  // Notificação / Feedback
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isFinishingSale, setIsFinishingSale] = useState(false);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 3500);
  };

  // Iniciar Nova Venda (limpa carrinho, formulário e foca na busca)
  const handleStartNewSale = () => {
    if (cartItems.length > 0) {
      if (!window.confirm('Deseja iniciar uma nova venda? Os itens atuais do carrinho serão descartados.')) {
        return;
      }
    }

    setCartItems([]);
    setClienteNome('');
    setClienteCpfCnpj('');
    setObservacoes('');
    setFormaPagamento('PIX');
    setSearchProductTerm('');
    setSelectedProductToAdd(null);
    setQuantityToAdd(1);
    setDescontoToAdd(0);
    setViewMode('NOVA_VENDA');
    showToast('Nova venda iniciada! Busque e selecione produtos no catálogo.');

    setTimeout(() => {
      const searchInput = document.getElementById('search-product-sale');
      if (searchInput) {
        searchInput.focus();
        searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  // Produtos filtrados para adicionar ao carrinho (por ID, SKU, Nome, NCM ou Código de Barras)
  const filteredProducts = useMemo(() => {
    if (!searchProductTerm.trim()) return products.slice(0, 15);
    const term = searchProductTerm.toLowerCase().trim();
    return products.filter((p) => {
      const prodId = (p.id || '').toLowerCase();
      const prodIdNum = (p.idProduto || '').toLowerCase();
      return (
        prodId.includes(term) ||
        prodIdNum.includes(term) ||
        p.descricao.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term) ||
        (p.ncm && p.ncm.includes(term)) ||
        (p.codigoBarras && p.codigoBarras.includes(term))
      );
    });
  }, [products, searchProductTerm]);

  // Cálculos do Carrinho
  const cartTotals = useMemo(() => {
    const subtotal = cartItems.reduce((acc, it) => acc + it.subtotal, 0);
    const custoTotal = cartItems.reduce((acc, it) => acc + it.custoUnitario * it.quantidade, 0);
    const totalCbs = cartItems.reduce((acc, it) => acc + it.valorCbs, 0);
    const totalIbs = cartItems.reduce((acc, it) => acc + it.valorIbs, 0);
    const totalIpi = cartItems.reduce((acc, it) => acc + it.valorIpi, 0);
    const totalTributos = totalCbs + totalIbs + totalIpi;
    const lucroTotal = subtotal - custoTotal - totalTributos;

    return {
      subtotal,
      valorTotal: subtotal,
      custoTotal,
      lucroTotal,
      totalCbs,
      totalIbs,
      totalIpi,
      totalTributos,
      totalItens: cartItems.reduce((acc, it) => acc + it.quantidade, 0),
    };
  }, [cartItems]);

  // Adicionar Produto ao Carrinho
  const handleAddToCart = (product: ProdutoOutput) => {
    if (product.quantidade_estoque <= 0) {
      showToast(`Atenção: '${product.descricao}' não possui estoque disponível!`, 'error');
      return;
    }

    const qty = Math.max(1, quantityToAdd);
    if (qty > product.quantidade_estoque) {
      showToast(
        `Quantidade solicitada (${qty}) maior que o saldo em estoque (${product.quantidade_estoque})!`,
        'error'
      );
      return;
    }

    const precoVenda = product.precificacao?.preco_venda_final ?? 0;
    const custoUnit = product.custos?.custo_liquido_unitario ?? 0;
    const desc = Math.min(precoVenda * 0.9, Math.max(0, descontoToAdd));
    const precoEfetivo = precoVenda - desc;
    const subtotal = precoEfetivo * qty;

    const tempRef = getTemporalTaxReference(new Date(), product.ncm);
    const aliqCbs =
      product.reforma_tributaria?.aliquota_cbs_pct ??
      product.tributos_unitarios?.aliquota_cbs_pct ??
      tempRef.cbs.aliquota;
    const aliqIbs =
      product.reforma_tributaria?.aliquota_ibs_pct ??
      product.tributos_unitarios?.aliquota_ibs_pct ??
      tempRef.ibs.aliquotaTotal;
    const aliqIpi =
      product.reforma_tributaria?.aliquota_ipi_pct ??
      product.tributos_unitarios?.aliquota_ipi_pct ??
      0;

    const vCbs = subtotal * (aliqCbs / 100);
    const vIbs = subtotal * (aliqIbs / 100);
    const vIpi = subtotal * (aliqIpi / 100);
    const vTrib = vCbs + vIbs + vIpi;
    const lucro = subtotal - custoUnit * qty - vTrib;

    const existingIdx = cartItems.findIndex((it) => it.sku === product.sku);

    if (existingIdx >= 0) {
      const updated = [...cartItems];
      const existing = updated[existingIdx];
      const newQty = existing.quantidade + qty;

      if (newQty > product.quantidade_estoque) {
        showToast(
          `Limite de estoque atingido para '${product.descricao}' (${product.quantidade_estoque} un disponíveis).`,
          'error'
        );
        return;
      }

      const newSubtotal = precoEfetivo * newQty;
      const newCbs = newSubtotal * (aliqCbs / 100);
      const newIbs = newSubtotal * (aliqIbs / 100);
      const newIpi = newSubtotal * (aliqIpi / 100);

      updated[existingIdx] = {
        ...existing,
        quantidade: newQty,
        subtotal: newSubtotal,
        valorCbs: newCbs,
        valorIbs: newIbs,
        valorIpi: newIpi,
        totalTributos: newCbs + newIbs + newIpi,
        lucroItem: newSubtotal - custoUnit * newQty - (newCbs + newIbs + newIpi),
      };
      setCartItems(updated);
    } else {
      const newItem: SaleItem = {
        id: `ITEM-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        sku: product.sku,
        descricao: product.descricao,
        ncm: product.ncm || '',
        quantidade: qty,
        precoUnitario: precoVenda,
        custoUnitario: custoUnit,
        descontoUnitario: desc,
        subtotal,
        aliquotaCbs: aliqCbs,
        valorCbs: vCbs,
        aliquotaIbs: aliqIbs,
        valorIbs: vIbs,
        aliquotaIpi: aliqIpi,
        valorIpi: vIpi,
        totalTributos: vTrib,
        lucroItem: lucro,
      };
      setCartItems([...cartItems, newItem]);
    }

    // Reset seleção
    setSelectedProductToAdd(null);
    setQuantityToAdd(1);
    setDescontoToAdd(0);
    setSearchProductTerm('');
    showToast(`Adicionado: ${product.descricao} (${qty} un)`);
  };

  // Remover Item do Carrinho
  const handleRemoveFromCart = (itemId: string) => {
    setCartItems(cartItems.filter((it) => it.id !== itemId));
  };

  // Alterar Quantidade no Carrinho
  const handleUpdateCartQty = (sku: string, newQty: number) => {
    if (newQty <= 0) {
      setCartItems(cartItems.filter((it) => it.sku !== sku));
      return;
    }

    const prod = products.find((p) => p.sku === sku);
    if (prod && newQty > prod.quantidade_estoque) {
      showToast(`Estoque máximo disponível: ${prod.quantidade_estoque}`, 'error');
      return;
    }

    setCartItems(
      cartItems.map((it) => {
        if (it.sku === sku) {
          const sub = (it.precoUnitario - it.descontoUnitario) * newQty;
          const vCbs = sub * (it.aliquotaCbs / 100);
          const vIbs = sub * (it.aliquotaIbs / 100);
          const vIpi = sub * (it.aliquotaIpi / 100);
          const vTrib = vCbs + vIbs + vIpi;
          return {
            ...it,
            quantidade: newQty,
            subtotal: sub,
            valorCbs: vCbs,
            valorIbs: vIbs,
            valorIpi: vIpi,
            totalTributos: vTrib,
            lucroItem: sub - it.custoUnitario * newQty - vTrib,
          };
        }
        return it;
      })
    );
  };

  // Finalizar Venda e Baixar Estoque
  const handleFinishSale = async () => {
    if (isFinishingSale) return;

    if (cartItems.length === 0) {
      showToast('Adicione pelo menos um produto ao carrinho para finalizar a venda.', 'error');
      return;
    }

    setIsFinishingSale(true);

    try {
      const saleNumber = sales.length + 1;
      const saleId = `VEND-${Date.now()}`;
      const nowIso = new Date().toISOString();

      // 1. Cria a venda
      const newSale: Sale = {
        id: saleId,
        numero: saleNumber,
        dataHora: nowIso,
        clienteNome: clienteNome.trim() || 'Consumidor Final',
        clienteCpfCnpj: clienteCpfCnpj.trim() || undefined,
        formaPagamento,
        itens: [...cartItems],
        subtotal: cartTotals.subtotal,
        descontoTotal: 0,
        valorTotal: cartTotals.valorTotal,
        custoTotal: cartTotals.custoTotal,
        lucroTotal: cartTotals.lucroTotal,
        totalCbs: cartTotals.totalCbs,
        totalIbs: cartTotals.totalIbs,
        totalIpi: cartTotals.totalIpi,
        totalTributos: cartTotals.totalTributos,
        status: 'VENDA_AGUARDANDO_DOCUMENTO_FISCAL',
        estoqueBaixado: true,
        pixKey: formaPagamento === 'PIX' ? DEFAULT_PIX_KEY : undefined,
        observacoes: observacoes.trim() || undefined,
      };

      // 2. Baixa no Estoque Físico
      const currentProducts = storageService.loadProducts();
      const updatedProducts = [...currentProducts];
      const stockMovementsToSave: StockMovement[] = [];
      const changedProducts: ProdutoOutput[] = [];

      cartItems.forEach((item) => {
        const prodIndex = updatedProducts.findIndex((p) => p.sku === item.sku);
        if (prodIndex >= 0) {
          const p = updatedProducts[prodIndex];
          const newQty = Math.max(0, p.quantidade_estoque - item.quantidade);
          const pUpdated: ProdutoOutput = {
            ...p,
            quantidade_estoque: newQty,
            visao_estoque_consolidada: {
              ...p.visao_estoque_consolidada,
              valor_total_custo_bruto: newQty * (p.custos?.preco_compra_bruto ?? 0),
              valor_total_custo_liquido: newQty * (p.custos?.custo_liquido_unitario ?? 0),
              faturamento_estimado_total: newQty * (p.precificacao?.preco_venda_final ?? 0),
              lucro_total_estimado:
                newQty * (p.precificacao?.margem_reais ?? p.precificacao?.lucro_unitario_reais ?? 0),
            },
          };
          updatedProducts[prodIndex] = pUpdated;
          changedProducts.push(pUpdated);

          // Registra a movimentação de saída
          stockMovementsToSave.push({
            id: `MOV-SALE-${saleNumber}-${item.sku}`,
            productId: item.sku,
            productDescription: item.descricao,
            saleId: newSale.id,
            saleNumber: newSale.numero,
            quantity: item.quantidade,
            unitCost: item.custoUnitario,
            totalCost: item.custoUnitario * item.quantidade,
            movementDate: nowIso,
            movementType: 'SAIDA_VENDA',
            source: 'VENDA',
            user: 'Operador de Caixa',
            notes: `Saída por venda nº ${saleNumber} para ${newSale.clienteNome}.`,
          });
        }
      });

      // Salva produtos e movimentações no cache local
      storageService.saveProducts(updatedProducts);
      storageService.saveStockMovementsBatch(stockMovementsToSave);

      // Sincroniza cada produto com estoque baixado no banco PostgreSQL Neon remoto
      await Promise.allSettled(
        changedProducts.map((p) => storageService.saveProductToBackend(p))
      );

      // 3. Cria documento fiscal interno estruturado
      const fiscalDoc: FiscalDocument = {
        id: `DOC-FISC-${saleId}`,
        numero: saleNumber.toString(),
        serie: '1',
        tipo: 'NFCe',
        dataHoraEmissao: nowIso,
        status: 'AGUARDANDO_INTEGRACAO',
        vendaId: saleId,
        valorTotal: newSale.valorTotal,
        chaveAcesso: `352609000000000000006500100000000${saleNumber}100000001`,
        danfeImpresso: true,
      };
      storageService.saveFiscalDocument(fiscalDoc);

      // 4. Salva a venda no storage
      storageService.saveSale(newSale);
      setSales(storageService.loadSales());

      // 5. Registra log de auditoria
      const auditLog: TaxAuditLog = {
        id: `LOG-SALE-${Date.now()}`,
        dataHora: nowIso,
        usuario: 'Operador de Vendas',
        regraId: saleId,
        regraNome: `Venda nº ${saleNumber}`,
        acao: 'VENDA_FINALIZADA',
        motivo: `Venda nº ${saleNumber} finalizada com sucesso. Estoque de ${cartItems.length} item(ns) baixado automaticamente.`,
        fonte: 'USUARIO',
        vigencia: nowIso.slice(0, 10),
      };
      storageService.saveAuditLog(auditLog);

      // 6. Notifica o sistema pai para atualizar o estoque
      onStockUpdated();

      // Limpa carrinho e formulário
      setCartItems([]);
      setClienteNome('');
      setClienteCpfCnpj('');
      setObservacoes('');

      // Abre modal de conclusão da venda
      setSaleCompletedModal(newSale);
      showToast(`Venda nº ${saleNumber} finalizada com sucesso! Estoque baixado.`);
    } catch (err: any) {
      showToast(`Erro ao finalizar venda: ${err.message}`, 'error');
    } finally {
      setIsFinishingSale(false);
    }
  };

  // Copiar chave PIX
  const handleCopyPix = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {feedback && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between shadow-lg border transition-all ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/80 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
            )}
            <span className="text-sm font-medium">{feedback.text}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Header do Módulo de Vendas */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <ShoppingCart className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Ponto de Vendas & Baixa de Estoque
                </h2>
                <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
                  CBS/IBS Automático
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Faturamento rápido com cálculo em tempo real dos tributos da Reforma, baixa automática no saldo físico
                e emissão de cupom fiscal/térmico para o consumidor.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              id="btn-nova-venda"
              onClick={handleStartNewSale}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer active:scale-95"
              title="Iniciar uma nova venda e focar na seleção de produtos"
            >
              <Plus className="h-4 w-4" />
              <span>Nova Venda</span>
            </button>
            <button
              id="btn-historico-vendas"
              onClick={() => setViewMode(viewMode === 'HISTORICO' ? 'NOVA_VENDA' : 'HISTORICO')}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'HISTORICO'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Receipt className="h-4 w-4" />
              <span>{viewMode === 'HISTORICO' ? 'Voltar ao PDV' : `Histórico de Vendas (${sales.length})`}</span>
            </button>
          </div>
        </div>
      </div>

      {/* VISÃO 1: NOVA VENDA */}
      {viewMode === 'NOVA_VENDA' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Coluna Esquerda: Catálogo e Seleção de Itens (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Barra de Pesquisa de Produtos */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                Buscar Produto do Estoque
              </label>
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="search-product-sale"
                  type="text"
                  value={searchProductTerm}
                  onChange={(e) => setSearchProductTerm(e.target.value)}
                  placeholder="Buscar por ID (#0001), Nome, SKU ou NCM do produto..."
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Lista de Produtos Encontrados */}
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
                {filteredProducts.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    Nenhum produto encontrado no estoque com o termo digitado.
                  </div>
                ) : (
                  filteredProducts.map((p) => {
                    const inStock = p.quantidade_estoque > 0;
                    const displayId = p.idProduto || p.id || p.sku;
                    return (
                      <div
                        key={p.sku}
                        className="py-2.5 px-2 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-xl transition-colors"
                      >
                        <div className="max-w-[65%]">
                          <div className="font-semibold text-slate-900 dark:text-white text-xs sm:text-sm truncate">
                            {p.descricao}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center space-x-2 mt-0.5">
                            <span className="font-mono px-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold">
                              #{displayId}
                            </span>
                            <span>•</span>
                            <span className="font-mono">SKU: {p.sku}</span>
                            <span>•</span>
                            <span
                              className={`font-semibold ${
                                inStock
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-500'
                              }`}
                            >
                              Estoque: {p.quantidade_estoque} un
                            </span>
                            <span>•</span>
                            <span className="text-slate-500">
                              CBS: {p.reforma_tributaria?.aliquota_cbs_pct ?? p.tributos_unitarios?.aliquota_cbs_pct ?? 0.9}% | IBS: {p.reforma_tributaria?.aliquota_ibs_pct ?? p.tributos_unitarios?.aliquota_ibs_pct ?? 0.1}%
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <div className="text-right">
                            <div className="font-black text-slate-900 dark:text-white text-xs sm:text-sm">
                              {formatCurrencyBRL(p.precificacao?.preco_venda_final ?? 0)}
                            </div>
                            <div className="text-[10px] text-slate-400">Preço Venda</div>
                          </div>

                          <button
                            disabled={!inStock}
                            onClick={() => handleAddToCart(p)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1 transition-all ${
                              inStock
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Adicionar</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Dados do Cliente e Forma de Pagamento */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Dados do Comprador & Pagamento
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Nome do Cliente
                    </label>
                    {customers && customers.length > 0 && (
                      <select
                        onChange={(e) => {
                          const selected = customers.find((c) => c.nomeRazaoSocial === e.target.value);
                          if (selected) {
                            setClienteNome(selected.nomeRazaoSocial);
                            if (selected.cpfCnpj) setClienteCpfCnpj(selected.cpfCnpj);
                          }
                        }}
                        className="text-[10px] bg-transparent text-emerald-600 dark:text-emerald-400 font-bold cursor-pointer hover:underline"
                        defaultValue=""
                      >
                        <option value="" disabled>
                          Selecionar cliente cadastrado...
                        </option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.nomeRazaoSocial} className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900">
                            {c.nomeRazaoSocial} {c.cpfCnpj ? `(${c.cpfCnpj})` : ''}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <input
                    type="text"
                    value={clienteNome}
                    onChange={(e) => setClienteNome(e.target.value)}
                    placeholder="Consumidor Final"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    CPF ou CNPJ (Opcional)
                  </label>
                  <input
                    type="text"
                    value={clienteCpfCnpj}
                    onChange={(e) => setClienteCpfCnpj(e.target.value)}
                    placeholder="000.000.000-00"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Forma de Pagamento
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                  {(
                    [
                      { id: 'PIX', label: 'PIX', icon: QrCode },
                      { id: 'CARTAO_DEBITO', label: 'Débito', icon: CreditCard },
                      { id: 'CARTAO_CREDITO', label: 'Crédito', icon: CreditCard },
                      { id: 'DINHEIRO', label: 'Dinheiro', icon: DollarSign },
                      { id: 'BOLETO', label: 'Boleto', icon: FileText },
                      { id: 'A_PRAZO', label: 'A Prazo', icon: Clock },
                    ] as const
                  ).map((m) => {
                    const Icon = m.icon;
                    const isSelected = formaPagamento === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setFormaPagamento(m.id)}
                        className={`p-2.5 rounded-xl border text-center flex flex-col items-center justify-center space-y-1 transition-all ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold ring-2 ring-emerald-500/20'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span className="text-[10px] sm:text-xs">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Observações da Venda
                </label>
                <input
                  type="text"
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Ex: Entrega agendada, pedido via WhatsApp..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Coluna Direita: Resumo do Carrinho e Faturamento (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between min-h-[500px]">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center space-x-2">
                    <ShoppingCart className="h-5 w-5 text-emerald-500" />
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                      Carrinho de Venda
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-slate-500">
                    {cartTotals.totalItens} un
                  </span>
                </div>

                {/* Lista de Itens no Carrinho */}
                <div className="py-3 divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                  {cartItems.length === 0 ? (
                    <div className="py-12 text-center text-slate-400">
                      <ShoppingCart className="h-10 w-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                      <p className="text-xs font-medium">Carrinho vazio</p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Selecione produtos ao lado para incluir nesta venda.
                      </p>
                    </div>
                  ) : (
                    cartItems.map((it) => (
                      <div key={it.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div className="max-w-[55%]">
                          <div className="font-semibold text-slate-900 dark:text-white truncate">
                            {it.descricao}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Unit: {formatCurrencyBRL(it.precoUnitario)} • CBS+IBS: {formatCurrencyBRL(it.totalTributos)}
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          {/* Botões de ajuste de quantidade */}
                          <div className="flex items-center space-x-1 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-0.5 bg-slate-50 dark:bg-slate-800">
                            <button
                              onClick={() => handleUpdateCartQty(it.sku, it.quantidade - 1)}
                              className="text-slate-500 hover:text-slate-800 dark:hover:text-white px-1 text-xs font-bold"
                            >
                              -
                            </button>
                            <span className="font-bold px-1 text-xs">{it.quantidade}</span>
                            <button
                              onClick={() => handleUpdateCartQty(it.sku, it.quantidade + 1)}
                              className="text-slate-500 hover:text-slate-800 dark:hover:text-white px-1 text-xs font-bold"
                            >
                              +
                            </button>
                          </div>

                          <div className="font-black text-slate-900 dark:text-white min-w-[65px] text-right">
                            {formatCurrencyBRL(it.subtotal)}
                          </div>

                          <button
                            onClick={() => handleRemoveFromCart(it.id)}
                            className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Totalizador & Botão de Finalização */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-500 dark:text-slate-400">
                    <span>Subtotal Bruto</span>
                    <span>{formatCurrencyBRL(cartTotals.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-500 dark:text-slate-400">
                    <span>Custo das Mercadorias (CMV)</span>
                    <span className="font-mono">{formatCurrencyBRL(cartTotals.custoTotal)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                    <span>Tributos Estimados Reforma (CBS + IBS)</span>
                    <span>{formatCurrencyBRL(cartTotals.totalTributos)}</span>
                  </div>
                  <div className="flex justify-between text-slate-500 dark:text-slate-400">
                    <span>Margem de Lucro Estimada</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrencyBRL(cartTotals.lucroTotal)}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    Total a Cobrar ({formaPagamento})
                  </span>
                  <span className="text-xl font-black text-slate-900 dark:text-white">
                    {formatCurrencyBRL(cartTotals.valorTotal)}
                  </span>
                </div>

                <button
                  id="finalizar-venda-btn"
                  disabled={cartItems.length === 0 || isFinishingSale}
                  onClick={handleFinishSale}
                  className={`w-full py-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-xs transition-all ${
                    cartItems.length > 0 && !isFinishingSale
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-emerald-500/20 active:scale-[0.99]'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isFinishingSale ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Finalizando Venda...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Finalizar Venda & Baixar Estoque</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VISÃO 2: HISTÓRICO DE VENDAS */}
      {viewMode === 'HISTORICO' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Histórico Consolidado de Vendas ({sales.length})
            </h3>
            <div className="text-xs text-slate-500">
              Faturamento Acumulado:{' '}
              <strong className="text-slate-900 dark:text-white">
                {formatCurrencyBRL(sales.reduce((acc, s) => acc + (s.valorTotal || 0), 0))}
              </strong>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4"># Venda</th>
                  <th className="py-3 px-4">Data / Hora</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Pagamento</th>
                  <th className="py-3 px-4 text-center">Itens</th>
                  <th className="py-3 px-4 text-right">Total Venda</th>
                  <th className="py-3 px-4 text-right">CBS/IBS</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sales.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      Nenhuma venda registrada ainda. Realize sua primeira venda no Ponto de Vendas.
                    </td>
                  </tr>
                ) : (
                  sales.map((sale) => (
                    <tr
                      key={sale.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          Venda #{sale.numero}
                        </div>
                        {sale.convertedFromQuotationId && (
                          <div className="inline-flex items-center space-x-1 px-1.5 py-0.5 mt-0.5 rounded bg-purple-100 dark:bg-purple-950/60 text-[10px] text-purple-700 dark:text-purple-300 font-medium">
                            <span>Origem: Orç. {sale.convertedFromQuotationId}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-500 font-mono text-xs">
                        {sale.dataHora ? sale.dataHora.slice(0, 16).replace('T', ' ') : '-'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {sale.clienteNome || 'Consumidor Final'}
                        </div>
                        {sale.clienteCpfCnpj && (
                          <div className="text-[10px] text-slate-400 font-mono">
                            {sale.clienteCpfCnpj}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {sale.formaPagamento || 'PIX'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-semibold">
                        {(sale.itens || []).reduce((acc, it) => acc + (it.quantidade || 0), 0)} un
                      </td>
                      <td className="py-3 px-4 text-right font-black text-slate-900 dark:text-white">
                        {formatCurrencyBRL(sale.valorTotal || 0)}
                      </td>
                      <td className="py-3 px-4 text-right text-emerald-600 dark:text-emerald-400 font-medium">
                        {formatCurrencyBRL(sale.totalTributos || 0)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                          Estoque Baixado
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => setSelectedSaleToPrint(sale)}
                          title="Imprimir Cupom / Notinha Fiscal"
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: VENDA CONCLUÍDA */}
      {saleCompletedModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSaleCompletedModal(null);
            }
          }}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-6 w-6" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Venda #{saleCompletedModal.numero} Concluída!
                </h3>
              </div>
              <button
                onClick={() => setSaleCompletedModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Data / Hora:</span>
                <span className="font-mono">
                  {saleCompletedModal.dataHora?.replace('T', ' ').slice(0, 19)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Cliente:</span>
                <span className="font-semibold">{saleCompletedModal.clienteNome}</span>
              </div>
              {saleCompletedModal.clienteCpfCnpj && (
                <div className="flex justify-between">
                  <span className="text-slate-500">CPF/CNPJ:</span>
                  <span className="font-mono">{saleCompletedModal.clienteCpfCnpj}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Pagamento:</span>
                <span className="font-bold text-emerald-600">
                  {saleCompletedModal.formaPagamento}
                </span>
              </div>
              <div className="flex justify-between text-sm pt-2 border-t border-slate-100 dark:border-slate-800 font-bold">
                <span>Total Faturado:</span>
                <span className="text-slate-900 dark:text-white font-mono">
                  {formatCurrencyBRL(saleCompletedModal.valorTotal)}
                </span>
              </div>
            </div>

            {/* Quadro PIX se aplicável */}
            {saleCompletedModal.formaPagamento === 'PIX' && saleCompletedModal.pixKey && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800/60 space-y-2">
                <div className="flex items-center space-x-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs">
                  <QrCode className="h-4 w-4" />
                  <span>Pagamento Instantâneo PIX</span>
                </div>
                <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800 text-[11px] font-mono">
                  <span className="truncate max-w-[240px]">{saleCompletedModal.pixKey}</span>
                  <button
                    onClick={() => handleCopyPix(saleCompletedModal.pixKey!)}
                    className="flex items-center space-x-1 text-emerald-600 hover:text-emerald-700 font-bold ml-2 cursor-pointer"
                  >
                    {copiedPix ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedPix ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Aviso de Emissão Fiscal */}
            <div className="bg-amber-50 dark:bg-amber-950/40 p-3 rounded-xl border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200">
              <strong>Status Fiscal:</strong> Venda registrada e estoque baixado com sucesso. O sistema gerou
              o registro estruturado e o cupom de controle interno. Para emissão de NFC-e com validade jurídica perante
              o fisco estadual, configure o Certificado Digital A1.
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => {
                  setSelectedSaleToPrint(saleCompletedModal);
                  setSaleCompletedModal(null);
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center space-x-1.5 cursor-pointer transition-colors"
              >
                <Printer className="h-4 w-4" />
                <span>Imprimir Cupom</span>
              </button>

              <button
                onClick={() => {
                  setSaleCompletedModal(null);
                  handleStartNewSale();
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-all active:scale-95"
              >
                Nova Venda
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: IMPRESSÃO DE CUPOM / NOTINHA TÉRMICA */}
      {selectedSaleToPrint && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedSaleToPrint(null);
            }
          }}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
              <div className="flex items-center space-x-2">
                <Printer className="h-5 w-5 text-emerald-500" />
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  Notinha Fiscal / Cupom Térmico (Venda #{selectedSaleToPrint.numero})
                </h3>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center space-x-1"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Imprimir</span>
                </button>
                <button
                  onClick={() => setSelectedSaleToPrint(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Seletor de Formato */}
            <div className="px-4 py-2 bg-slate-100 dark:bg-slate-800 flex items-center justify-center space-x-2 border-b border-slate-200 dark:border-slate-700">
              <span className="text-xs text-slate-500">Formato:</span>
              {(['80mm', '58mm', 'A4'] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setReceiptFormat(fmt)}
                  className={`px-2.5 py-0.5 rounded text-xs font-semibold ${
                    receiptFormat === fmt
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>

            {/* Visual do Cupom Térmico */}
            <div className="p-6 overflow-y-auto bg-slate-100 flex justify-center">
              <div
                className={`bg-white text-slate-900 shadow-lg p-4 font-mono text-[11px] leading-tight space-y-2 ${
                  receiptFormat === '58mm'
                    ? 'w-[260px]'
                    : receiptFormat === '80mm'
                    ? 'w-[340px]'
                    : 'w-[420px]'
                }`}
              >
                {/* Cabeçalho do Cupom */}
                <div className="text-center border-b border-dashed border-slate-400 pb-2">
                  <div className="font-bold text-xs uppercase">COMÉRCIO & SERVIÇOS FISCAIS</div>
                  <div className="text-[10px] text-slate-600">CNPJ: 00.000.000/0001-91</div>
                  <div className="text-[10px] text-slate-600">Rua do Comércio, 250 - Centro</div>
                  <div className="font-bold mt-1">CUPOM DE VENDA / NOTINHA</div>
                  <div className="text-[10px]">Venda Nº: {selectedSaleToPrint.numero}</div>
                  <div className="text-[9px] text-slate-500">
                    {selectedSaleToPrint.dataHora
                      ? selectedSaleToPrint.dataHora.replace('T', ' ').slice(0, 19)
                      : '-'}
                  </div>
                </div>

                {/* Dados do Cliente */}
                <div className="border-b border-dashed border-slate-400 pb-1 text-[10px]">
                  <div>Consumidor: {selectedSaleToPrint.clienteNome || 'Consumidor Final'}</div>
                  {selectedSaleToPrint.clienteCpfCnpj && (
                    <div>CPF/CNPJ: {selectedSaleToPrint.clienteCpfCnpj}</div>
                  )}
                </div>

                {/* Itens */}
                <div className="border-b border-dashed border-slate-400 pb-2 space-y-1">
                  <div className="font-bold flex justify-between text-[10px]">
                    <span>ITEM / DESCRIÇÃO</span>
                    <span>TOTAL</span>
                  </div>
                  {(selectedSaleToPrint.itens || []).map((it, idx) => (
                    <div key={it.id || idx}>
                      <div className="font-semibold truncate">
                        {idx + 1}. {it.descricao}
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-600">
                        <span>
                          {it.quantidade} un x {formatCurrencyBRL(it.precoUnitario || 0)}
                        </span>
                        <span className="font-bold text-slate-900">{formatCurrencyBRL(it.subtotal || 0)}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totais */}
                <div className="border-b border-dashed border-slate-400 pb-2 space-y-0.5 text-right">
                  <div className="flex justify-between">
                    <span>Qtd Total de Itens:</span>
                    <span className="font-bold">
                      {(selectedSaleToPrint.itens || []).reduce((acc, it) => acc + (it.quantidade || 0), 0)}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-xs">
                    <span>TOTAL R$:</span>
                    <span>{formatCurrencyBRL(selectedSaleToPrint.valorTotal || 0)}</span>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-600">
                    <span>Forma de Pagamento:</span>
                    <span>{selectedSaleToPrint.formaPagamento || 'PIX'}</span>
                  </div>
                </div>

                {/* Tributos da Reforma */}
                <div className="border-b border-dashed border-slate-400 pb-2 text-[9px] text-slate-600 space-y-0.5">
                  <div className="font-bold">INFORMAÇÃO TRIBUTÁRIA (EC 132/23):</div>
                  <div className="flex justify-between">
                    <span>CBS Estimada:</span>
                    <span>{formatCurrencyBRL(selectedSaleToPrint.totalCbs || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>IBS Estimado:</span>
                    <span>{formatCurrencyBRL(selectedSaleToPrint.totalIbs || 0)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Total Tributos Reforma:</span>
                    <span>{formatCurrencyBRL(selectedSaleToPrint.totalTributos || 0)}</span>
                  </div>
                </div>

                {/* Rodapé */}
                <div className="text-center text-[9px] text-slate-500 pt-1">
                  <div>Controle Interno de Caixa • Estoque Baixado</div>
                  <div>Obrigado pela preferência!</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
