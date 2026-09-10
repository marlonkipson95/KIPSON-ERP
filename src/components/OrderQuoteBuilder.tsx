import React, { useState } from 'react';
import {
  ProdutoOutput,
  ItemOrcamento,
  OrcamentoDetalhado,
  Customer,
  QuotationStatus,
  Sale,
  SaleItem,
  StockMovement,
  FiscalDocument,
  TaxAuditLog,
} from '../types';
import {
  calcularOrcamento,
  formatCurrencyBRL,
  formatPercent,
  round2,
} from '../utils/calculator';
import { storageService } from '../services/storageService';
import {
  FileText,
  Plus,
  Trash2,
  Printer,
  FileCode,
  ShieldCheck,
  Building,
  User,
  Calendar,
  AlertCircle,
  TrendingUp,
  Receipt,
  QrCode,
  CheckCircle,
  ShoppingCart,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { FiscalReceiptModal } from './FiscalReceiptModal';
import { QuotationPrintModal } from './QuotationPrintModal';
import { DEFAULT_PIX_KEY } from '../utils/pixPayload';

interface OrderQuoteBuilderProps {
  products: ProdutoOutput[];
  quote: OrcamentoDetalhado;
  onUpdateQuote: (quote: OrcamentoDetalhado) => void;
  onStockUpdated?: () => void;
  onNavigateToSales?: () => void;
}

export const OrderQuoteBuilder: React.FC<OrderQuoteBuilderProps> = ({
  products,
  quote,
  onUpdateQuote,
  onStockUpdated,
  onNavigateToSales,
}) => {
  const [selectedStockSku, setSelectedStockSku] = useState<string>('');
  const [addQty, setAddQty] = useState<number>(1);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState<boolean>(false);
  const [isA4ModalOpen, setIsA4ModalOpen] = useState<boolean>(false);
  const [conversionSuccessMessage, setConversionSuccessMessage] = useState<string | null>(null);
  const [conversionErrorMessage, setConversionErrorMessage] = useState<string | null>(null);
  const [isConverting, setIsConverting] = useState<boolean>(false);

  const customers: Customer[] = storageService.loadCustomers();
  const printConfig = storageService.loadPrintConfig();

  // Manipulação de itens
  const handleAddItemFromStock = () => {
    const prod = products.find((p) => p.sku === selectedStockSku);
    if (!prod) return;

    const novosItens = [
      ...quote.itens.map((it) => ({
        sku: it.sku,
        descricao: it.descricao,
        ncm: it.ncm,
        quantidade: it.quantidade,
        preco_unitario: it.preco_unitario,
        custo_unitario: it.custo_unitario,
        aliquota_cbs_pct: it.aliquota_cbs_pct,
        aliquota_ibs_pct: it.aliquota_ibs_pct,
        aliquota_ipi_pct: it.aliquota_ipi_pct,
      })),
      {
        sku: prod.sku,
        descricao: prod.descricao,
        ncm: prod.ncm,
        quantidade: addQty,
        preco_unitario: prod.precificacao.preco_venda_final,
        custo_unitario: prod.custos.custo_liquido_unitario,
        aliquota_cbs_pct: prod.tributos_unitarios.aliquota_cbs_pct,
        aliquota_ibs_pct: prod.tributos_unitarios.aliquota_ibs_pct,
        aliquota_ipi_pct: prod.tributos_unitarios.aliquota_ipi_pct,
      },
    ];

    const recalculo = calcularOrcamento(
      novosItens,
      quote.numero_orcamento,
      quote.cliente
    );
    onUpdateQuote(recalculo);
    setSelectedStockSku('');
    setAddQty(1);
  };

  const handleUpdateItemQuantity = (index: number, novaQtd: number) => {
    if (novaQtd <= 0) {
      handleRemoveItem(index);
      return;
    }

    const novosItens = quote.itens.map((it, idx) => ({
      sku: it.sku,
      descricao: it.descricao,
      ncm: it.ncm,
      quantidade: idx === index ? novaQtd : it.quantidade,
      preco_unitario: it.preco_unitario,
      custo_unitario: it.custo_unitario,
      aliquota_cbs_pct: it.aliquota_cbs_pct,
      aliquota_ibs_pct: it.aliquota_ibs_pct,
      aliquota_ipi_pct: it.aliquota_ipi_pct,
    }));

    const recalculo = calcularOrcamento(
      novosItens,
      quote.numero_orcamento,
      quote.cliente
    );
    onUpdateQuote(recalculo);
  };

  const handleRemoveItem = (index: number) => {
    const novosItens = quote.itens
      .filter((_, idx) => idx !== index)
      .map((it) => ({
        sku: it.sku,
        descricao: it.descricao,
        ncm: it.ncm,
        quantidade: it.quantidade,
        preco_unitario: it.preco_unitario,
        custo_unitario: it.custo_unitario,
        aliquota_cbs_pct: it.aliquota_cbs_pct,
        aliquota_ibs_pct: it.aliquota_ibs_pct,
        aliquota_ipi_pct: it.aliquota_ipi_pct,
      }));

    const recalculo = calcularOrcamento(
      novosItens,
      quote.numero_orcamento,
      quote.cliente
    );
    onUpdateQuote(recalculo);
  };

  const handleUpdateCliente = (cliente: string) => {
    const matched = customers.find(
      (c) => (c.nomeRazaoSocial || '').toLowerCase() === cliente.toLowerCase()
    );
    const enderecoFormatado = matched
      ? `${matched.logradouro || ''}${matched.numero ? `, ${matched.numero}` : ''}${matched.municipio ? ` - ${matched.municipio}` : ''}${matched.uf ? `/${matched.uf}` : ''}`
      : undefined;

    onUpdateQuote({
      ...quote,
      cliente,
      clienteId: matched?.id,
      clienteCpfCnpj: matched?.cpfCnpj,
      clienteEmail: matched?.email,
      clienteTelefone: matched?.telefone,
      clienteUf: matched?.uf,
      clienteEndereco: enderecoFormatado,
    });
  };

  const handleSelectCustomer = (customerId: string) => {
    const cust = customers.find((c) => c.id === customerId);
    if (!cust) return;
    const enderecoFormatado = `${cust.logradouro || ''}${cust.numero ? `, ${cust.numero}` : ''}${cust.municipio ? ` - ${cust.municipio}` : ''}${cust.uf ? `/${cust.uf}` : ''}`;
    onUpdateQuote({
      ...quote,
      cliente: cust.nomeRazaoSocial,
      clienteId: cust.id,
      clienteCpfCnpj: cust.cpfCnpj,
      clienteEmail: cust.email,
      clienteTelefone: cust.telefone,
      clienteUf: cust.uf,
      clienteEndereco: enderecoFormatado,
    });
  };

  const handleUpdateStatus = (status: QuotationStatus) => {
    const updated = {
      ...quote,
      status,
    };
    onUpdateQuote(updated);
    storageService.saveQuoteToHistory(updated);
  };

  // Conversão de Orçamento em Venda Efetiva (Gera Venda e baixa Estoque Físico com Idempotência)
  const handleConvertToSale = async () => {
    if (isConverting) return;
    setConversionErrorMessage(null);
    setConversionSuccessMessage(null);

    if (quote.itens.length === 0) {
      setConversionErrorMessage('Adicione pelo menos um item ao orçamento antes de convertê-lo em venda.');
      return;
    }

    if (quote.status === 'CONVERTIDO_EM_VENDA') {
      setConversionErrorMessage(`Este orçamento já foi convertido na Venda #${quote.convertedSaleNumber || ''}. Operação não repetida.`);
      return;
    }

    setIsConverting(true);
    try {
      const currentProducts = storageService.loadProducts();
      
      // 1. Validação de estoque para todos os itens
      const missingStockItems: string[] = [];
      quote.itens.forEach((it) => {
        const prod = currentProducts.find((p) => p.sku === it.sku);
        if (!prod || prod.quantidade_estoque < it.quantidade) {
          missingStockItems.push(
            `${it.descricao} (Necessário: ${it.quantidade}, Disponível: ${prod?.quantidade_estoque ?? 0})`
          );
        }
      });

      if (missingStockItems.length > 0) {
        setConversionErrorMessage(
          `Não há estoque suficiente para os seguintes itens:\n${missingStockItems.join('\n')}`
        );
        setIsConverting(false);
        return;
      }

      const existingSales = storageService.loadSales();
      const saleNumber = existingSales.length + 1;
      const saleId = `VEND-FROM-QUO-${Date.now()}`;
      const nowIso = new Date().toISOString();

      // 2. Cria itens de venda correspondentes
      const saleItems: SaleItem[] = quote.itens.map((it) => {
        const sub = it.preco_unitario * it.quantidade;
        const vCbs = sub * (it.aliquota_cbs_pct / 100);
        const vIbs = sub * (it.aliquota_ibs_pct / 100);
        const vIpi = sub * (it.aliquota_ipi_pct / 100);
        const vTrib = vCbs + vIbs + vIpi;
        return {
          id: `ITEM-QUO-${Date.now()}-${it.sku}`,
          sku: it.sku,
          descricao: it.descricao,
          ncm: it.ncm || '',
          quantidade: it.quantidade,
          precoUnitario: it.preco_unitario,
          custoUnitario: it.custo_unitario,
          descontoUnitario: 0,
          subtotal: sub,
          aliquotaCbs: it.aliquota_cbs_pct,
          valorCbs: vCbs,
          aliquotaIbs: it.aliquota_ibs_pct,
          valorIbs: vIbs,
          aliquotaIpi: it.aliquota_ipi_pct,
          valorIpi: vIpi,
          totalTributos: vTrib,
          lucroItem: sub - (it.custo_unitario * it.quantidade) - vTrib,
        };
      });

      // 3. Monta entidade Sale
      const newSale: Sale = {
        id: saleId,
        numero: saleNumber,
        dataHora: nowIso,
        clienteNome: quote.cliente || 'Consumidor Final',
        clienteCpfCnpj: quote.clienteCpfCnpj,
        formaPagamento: 'PIX',
        itens: saleItems,
        subtotal: quote.valor_total_geral,
        descontoTotal: quote.descontoTotal || 0,
        valorTotal: quote.valor_total_geral,
        custoTotal: quote.custo_total_orcamento,
        lucroTotal: quote.lucro_total_orcamento,
        totalCbs: quote.quadro_tributario_consolidado.total_cbs_reais,
        totalIbs: quote.quadro_tributario_consolidado.total_ibs_reais,
        totalIpi: quote.quadro_tributario_consolidado.total_ipi_reais,
        totalTributos: quote.quadro_tributario_consolidado.total_tributos_reais,
        status: 'VENDA_AGUARDANDO_DOCUMENTO_FISCAL',
        estoqueBaixado: true,
        pixKey: DEFAULT_PIX_KEY,
        observacoes: `Convertido do Orçamento nº ${quote.numero_orcamento}. ${quote.observacoes || ''}`.trim(),
        convertedFromQuotationId: quote.numero_orcamento,
        convertedFromQuotationNumber: quote.numero_orcamento,
      };

      // 4. Baixa no Estoque Físico e gera movimentações
      const updatedProducts = [...currentProducts];
      const stockMovementsToSave: StockMovement[] = [];
      const modifiedProds: any[] = [];

      quote.itens.forEach((it) => {
        const prodIndex = updatedProducts.findIndex((p) => p.sku === it.sku);
        if (prodIndex >= 0) {
          const p = updatedProducts[prodIndex];
          const newQty = Math.max(0, p.quantidade_estoque - it.quantidade);
          const updatedProd = {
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
          updatedProducts[prodIndex] = updatedProd;
          modifiedProds.push(updatedProd);

          stockMovementsToSave.push({
            id: `MOV-CONV-${saleNumber}-${it.sku}`,
            productId: it.sku,
            productDescription: it.descricao,
            saleId: newSale.id,
            saleNumber: newSale.numero,
            quantity: it.quantidade,
            unitCost: it.custo_unitario,
            totalCost: it.custo_unitario * it.quantidade,
            movementDate: nowIso,
            movementType: 'SAIDA_VENDA',
            source: 'VENDA',
            user: 'Conversão de Orçamento',
            notes: `Baixa automática por conversão do Orçamento nº ${quote.numero_orcamento} em Venda #${saleNumber}.`,
          });
        }
      });

      storageService.saveProducts(updatedProducts);
      storageService.saveStockMovementsBatch(stockMovementsToSave);
      storageService.saveSale(newSale);

      // Sincroniza em segundo plano ou aguarda persistência remota no Neon
      await Promise.allSettled(modifiedProds.map((prod) => storageService.saveProductToBackend(prod)));

      // 5. Gera documento fiscal interno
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

      // 6. Atualiza o status do orçamento para CONVERTIDO_EM_VENDA
      const updatedQuote: OrcamentoDetalhado = {
        ...quote,
        status: 'CONVERTIDO_EM_VENDA',
        convertedSaleId: saleId,
        convertedSaleNumber: saleNumber,
        convertedAt: nowIso,
      };
      onUpdateQuote(updatedQuote);
      storageService.saveQuoteToHistory(updatedQuote);

      // Notifica estoque atualizado
      if (onStockUpdated) {
        onStockUpdated();
      }

      setConversionSuccessMessage(`Orçamento nº ${quote.numero_orcamento} convertido com sucesso na Venda #${saleNumber}! Estoque baixado e sincronizado.`);
    } catch (err: any) {
      setConversionErrorMessage(`Erro ao converter orçamento em venda: ${err.message}`);
    } finally {
      setIsConverting(false);
    }
  };

  const handlePrint = () => {
    setIsA4ModalOpen(true);
  };

  const currentStatus: QuotationStatus = quote.status || 'ABERTO';

  const statusColors: Record<QuotationStatus, { bg: string; text: string; border: string }> = {
    RASCUNHO: { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-700 dark:text-slate-300', border: 'border-slate-300 dark:border-slate-700' },
    ABERTO: { bg: 'bg-blue-50 dark:bg-blue-950/60', text: 'text-blue-700 dark:text-blue-300', border: 'border-blue-300 dark:border-blue-800' },
    ENVIADO: { bg: 'bg-amber-50 dark:bg-amber-950/60', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-300 dark:border-amber-800' },
    APROVADO: { bg: 'bg-emerald-50 dark:bg-emerald-950/60', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-300 dark:border-emerald-800' },
    RECUSADO: { bg: 'bg-rose-50 dark:bg-rose-950/60', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-300 dark:border-rose-800' },
    EXPIRADO: { bg: 'bg-stone-100 dark:bg-stone-800', text: 'text-stone-600 dark:text-stone-400', border: 'border-stone-300 dark:border-stone-700' },
    CONVERTIDO_EM_VENDA: { bg: 'bg-purple-50 dark:bg-purple-950/60', text: 'text-purple-700 dark:text-purple-300', border: 'border-purple-300 dark:border-purple-800' },
    CANCELADO: { bg: 'bg-red-50 dark:bg-red-950/60', text: 'text-red-700 dark:text-red-300', border: 'border-red-300 dark:border-red-800' },
  };

  return (
    <div className="space-y-6">
      {/* Banner de Feedback de Conversão */}
      {conversionSuccessMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span className="text-xs sm:text-sm font-semibold">{conversionSuccessMessage}</span>
          </div>
          {onNavigateToSales && (
            <button
              onClick={onNavigateToSales}
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center space-x-1 cursor-pointer"
            >
              <span>Ver no Módulo de Vendas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {conversionErrorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/80 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span className="text-xs whitespace-pre-line font-medium">{conversionErrorMessage}</span>
          </div>
          <button
            onClick={() => setConversionErrorMessage(null)}
            className="text-xs font-bold underline cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Aviso de Não Documento Fiscal (Orçamento) */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-center justify-between text-xs text-amber-800 dark:text-amber-300">
        <div className="flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
          <span>
            <strong>AVISO LEGAL:</strong> Orçamentos e pedidos prévios não movimentam o estoque físico nem configuram receita tributável antes de serem convertidos em Venda.
          </span>
        </div>
        <span className="text-[11px] font-mono uppercase bg-amber-500/20 px-2 py-0.5 rounded font-bold">
          Simulação
        </span>
      </div>

      {/* Barra Superior com Controles e Ações */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Emissor de Pedidos & Orçamentos Fiscais
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Destaque transparente de CBS, IBS e IPI/IS em conformidade com as regras da Reforma Tributária.
          </p>
        </div>

        <div className="flex flex-wrap items-center space-x-2 w-full md:w-auto justify-end gap-y-2">
          {/* Seletor de Status do Orçamento */}
          <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-300 dark:border-slate-700">
            <span className="text-[10px] font-bold text-slate-500 px-1 uppercase">Status:</span>
            <select
              value={currentStatus}
              onChange={(e) => handleUpdateStatus(e.target.value as QuotationStatus)}
              className={`text-xs font-bold px-2 py-1 rounded-lg border cursor-pointer ${statusColors[currentStatus].bg} ${statusColors[currentStatus].text} ${statusColors[currentStatus].border}`}
            >
              <option value="RASCUNHO">Rascunho</option>
              <option value="ABERTO">Aberto</option>
              <option value="ENVIADO">Enviado</option>
              <option value="APROVADO">Aprovado</option>
              <option value="RECUSADO">Recusado</option>
              <option value="EXPIRADO">Expirado</option>
              <option value="CONVERTIDO_EM_VENDA">Convertido em Venda</option>
              <option value="CANCELADO">Cancelado</option>
            </select>
          </div>

          {/* Botão Converter em Venda */}
          <button
            id="converter-em-venda-btn"
            type="button"
            onClick={handleConvertToSale}
            disabled={quote.status === 'CONVERTIDO_EM_VENDA' || quote.itens.length === 0 || isConverting}
            className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer ${
              quote.status === 'CONVERTIDO_EM_VENDA' || isConverting
                ? 'bg-purple-100 text-purple-700 border border-purple-300 cursor-not-allowed'
                : 'bg-purple-600 hover:bg-purple-700 text-white'
            }`}
            title="Converte este orçamento em venda real, gerando baixa automática do estoque"
          >
            {isConverting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShoppingCart className="h-4 w-4" />
            )}
            <span>
              {isConverting
                ? 'Convertendo...'
                : quote.status === 'CONVERTIDO_EM_VENDA'
                ? `Venda #${quote.convertedSaleNumber || ''} Gerada`
                : 'Converter em Venda'}
            </span>
          </button>

          {/* Impressão Notinha Fiscal (80mm/58mm) */}
          <button
            id="gerar-notinha-pix-btn"
            type="button"
            onClick={() => setIsReceiptModalOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-xs transition-colors cursor-pointer"
          >
            <Receipt className="h-4 w-4 text-slate-950" />
            <span>Cupom / 80mm</span>
          </button>

          {/* Impressão A4 Profissional */}
          <button
            id="imprimir-orcamento-btn"
            onClick={handlePrint}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir A4 / PDF</span>
          </button>
        </div>
      </div>

      {/* Dados do Cabeçalho do Orçamento e Vínculo com Cliente */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center space-x-1">
            <FileText className="h-3.5 w-3.5 text-emerald-500" />
            <span>Número do Orçamento</span>
          </label>
          <input
            id="quote-number-input"
            type="text"
            value={quote.numero_orcamento}
            onChange={(e) => onUpdateQuote({ ...quote, numero_orcamento: e.target.value })}
            className="w-full px-3 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center justify-between">
            <span className="flex items-center space-x-1">
              <User className="h-3.5 w-3.5 text-emerald-500" />
              <span>Cliente / Razão Social</span>
            </span>
            <span className="text-[10px] text-slate-400">Selecione ou digite</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={quote.clienteId || ''}
              onChange={(e) => handleSelectCustomer(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="">-- Escolher Cliente Cadastrado --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nomeRazaoSocial} {c.cpfCnpj ? `(${c.cpfCnpj})` : ''}
                </option>
              ))}
            </select>
            <input
              id="quote-client-input"
              type="text"
              value={quote.cliente}
              onChange={(e) => handleUpdateCliente(e.target.value)}
              placeholder="Ou digite o nome avulso..."
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          {quote.clienteCpfCnpj && (
            <div className="text-[10px] text-slate-400 mt-1 flex items-center space-x-2">
              <span>CPF/CNPJ: <strong>{quote.clienteCpfCnpj}</strong></span>
              {quote.clienteUf && <span>• UF: <strong>{quote.clienteUf}</strong></span>}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center space-x-1">
            <Calendar className="h-3.5 w-3.5 text-emerald-500" />
            <span>Data de Emissão</span>
          </label>
          <input
            type="text"
            readOnly
            value={quote.data_emissao}
            className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400"
          />
        </div>
      </div>

      {/* Adicionar Itens do Estoque ao Orçamento */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center space-x-1.5">
          <Plus className="h-4 w-4 text-emerald-500" />
          <span>Adicionar Produto do Estoque ao Orçamento</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-8">
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Selecione o Produto em Estoque
            </label>
            <select
              id="select-stock-product"
              value={selectedStockSku}
              onChange={(e) => setSelectedStockSku(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">-- Escolha um produto ({products.length} disponíveis) --</option>
              {products.map((p) => (
                <option key={p.sku} value={p.sku}>
                  [{p.sku}] {p.descricao} — Preço: {formatCurrencyBRL(p.precificacao?.preco_venda_final ?? 0)} (Estoque: {p.quantidade_estoque})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Qtd. Pedida
            </label>
            <input
              type="number"
              min="1"
              value={addQty}
              onChange={(e) => setAddQty(Math.max(1, Number(e.target.value)))}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              id="btn-confirm-add-item"
              type="button"
              disabled={!selectedStockSku}
              onClick={handleAddItemFromStock}
              className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors flex items-center justify-center space-x-1"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Incluir Item</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabela de Itens do Pedido */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Itens do Pedido ({quote.itens.length})
          </h3>
          <span className="text-xs text-slate-500">
            Preços com formação por dentro e destaque de impostos
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Item / Descrição</th>
                <th className="py-3 px-3">NCM</th>
                <th className="py-3 px-3 text-center">Qtd</th>
                <th className="py-3 px-3 text-right">Valor Unit.</th>
                <th className="py-3 px-3 text-right">Subtotal</th>
                <th className="py-3 px-3 text-center">CBS ({formatPercent(quote.itens[0]?.aliquota_cbs_pct || 8.8)})</th>
                <th className="py-3 px-3 text-center">IBS ({formatPercent(quote.itens[0]?.aliquota_ibs_pct || 17.7)})</th>
                <th className="py-3 px-3 text-center">IPI / IS</th>
                <th className="py-3 px-3 text-right">Tributos Totais</th>
                <th className="py-3 px-3 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {quote.itens.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    Nenhum item incluído no orçamento. Selecione acima um produto do estoque para começar.
                  </td>
                </tr>
              ) : (
                quote.itens.map((item, index) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {item.descricao}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        SKU: {item.sku}
                      </div>
                    </td>

                    <td className="py-3 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {item.ncm}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <input
                        type="number"
                        min="1"
                        value={item.quantidade}
                        onChange={(e) => handleUpdateItemQuantity(index, Number(e.target.value))}
                        className="w-14 px-1.5 py-1 text-center font-bold text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      />
                    </td>

                    <td className="py-3 px-3 text-right font-mono text-slate-800 dark:text-slate-200">
                      {formatCurrencyBRL(item.preco_unitario)}
                    </td>

                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {formatCurrencyBRL(item.subtotal)}
                    </td>

                    <td className="py-3 px-3 text-center font-mono text-amber-600 dark:text-amber-400">
                      {formatCurrencyBRL(item.valor_cbs)}
                    </td>

                    <td className="py-3 px-3 text-center font-mono text-indigo-600 dark:text-indigo-400">
                      {formatCurrencyBRL(item.valor_ibs)}
                    </td>

                    <td className="py-3 px-3 text-center font-mono text-purple-600 dark:text-purple-400">
                      {formatCurrencyBRL(item.valor_ipi)}
                    </td>

                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrencyBRL(item.total_tributos_item)}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => handleRemoveItem(index)}
                        className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                        title="Remover item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quadro Tributário Transparente & Totais Finais */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Quadro Tributário Transparente Obrigatório (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center space-x-2 mb-3">
            <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Quadro Tributário Transparente (Lei de Informação Fiscal / IVA Dual)
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Discriminação individualizada dos tributos federais e subnacionais incidentes sobre a operação:
          </p>

          <div className="grid grid-cols-3 gap-3 text-xs mb-4">
            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900/50">
              <div className="text-amber-800 dark:text-amber-300 font-semibold">Total CBS (Federal)</div>
              <div className="text-base font-extrabold text-amber-900 dark:text-amber-200 font-mono mt-1">
                {formatCurrencyBRL(quote.quadro_tributario_consolidado.total_cbs_reais)}
              </div>
              <div className="text-[10px] text-amber-700/80 dark:text-amber-400 mt-0.5">
                Substitui PIS e COFINS
              </div>
            </div>

            <div className="p-3 bg-indigo-50 dark:bg-indigo-950/30 rounded-xl border border-indigo-200 dark:border-indigo-900/50">
              <div className="text-indigo-800 dark:text-indigo-300 font-semibold">Total IBS (Est/Mun)</div>
              <div className="text-base font-extrabold text-indigo-900 dark:text-indigo-200 font-mono mt-1">
                {formatCurrencyBRL(quote.quadro_tributario_consolidado.total_ibs_reais)}
              </div>
              <div className="text-[10px] text-indigo-700/80 dark:text-indigo-400 mt-0.5">
                Substitui ICMS e ISS
              </div>
            </div>

            <div className="p-3 bg-purple-50 dark:bg-purple-950/30 rounded-xl border border-purple-200 dark:border-purple-900/50">
              <div className="text-purple-800 dark:text-purple-300 font-semibold">Total IPI / Seletivo</div>
              <div className="text-base font-extrabold text-purple-900 dark:text-purple-200 font-mono mt-1">
                {formatCurrencyBRL(quote.quadro_tributario_consolidado.total_ipi_reais)}
              </div>
              <div className="text-[10px] text-purple-700/80 dark:text-purple-400 mt-0.5">
                Produtos industriais / Seletivo
              </div>
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-xs">
            <div>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Carga Tributária Efetiva do Pedido:
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Parcela do valor final repassada aos cofres públicos
              </p>
            </div>
            <div className="text-right">
              <div className="text-base font-black text-slate-900 dark:text-white font-mono">
                {formatPercent(quote.quadro_tributario_consolidado.carga_tributaria_efetiva_pct)}
              </div>
              <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 font-mono">
                {formatCurrencyBRL(quote.quadro_tributario_consolidado.total_tributos_reais)}
              </div>
            </div>
          </div>
        </div>

        {/* Totalizadores Financeiros e Valor Geral (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900 text-white rounded-2xl border border-slate-800 p-6 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Resumo Financeiro do Orçamento
            </span>

            <div className="mt-4 space-y-3 text-xs border-b border-slate-800 pb-4">
              <div className="flex justify-between text-slate-300">
                <span>Subtotal dos Produtos:</span>
                <span className="font-mono font-semibold">
                  {formatCurrencyBRL(quote.valor_total_geral)}
                </span>
              </div>

              <div className="flex justify-between text-slate-400">
                <span>Custo das Mercadorias (CMV):</span>
                <span className="font-mono">
                  {formatCurrencyBRL(quote.custo_total_orcamento)}
                </span>
              </div>

              <div className="flex justify-between text-emerald-400 font-semibold">
                <span>Lucro Operacional Previsto:</span>
                <span className="font-mono">
                  {formatCurrencyBRL(quote.lucro_total_orcamento)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-2">
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
              Valor Total Geral do Pedido
            </span>
            <div className="text-3xl sm:text-4xl font-black text-white font-mono tracking-tight mt-1">
              {formatCurrencyBRL(quote.valor_total_geral)}
            </div>
            <div className="mt-4 pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
              <div className="text-[11px] text-slate-400">
                Chave Pix: <span className="font-mono text-emerald-400 font-bold">{DEFAULT_PIX_KEY}</span>
              </div>
              <button
                id="btn-abrir-notinha-pix-footer"
                type="button"
                onClick={() => setIsReceiptModalOpen(true)}
                className="flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
              >
                <Receipt className="h-3.5 w-3.5" />
                <span>Emitir Notinha com QR Code</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal da Notinha Técnica Fiscal e QR Code Pix */}
      <FiscalReceiptModal
        quote={quote}
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        pixKey={DEFAULT_PIX_KEY}
      />

      {/* Modal de Impressão A4 do Orçamento (Profissional com Carimbo Legal Não Fiscal) */}
      <QuotationPrintModal
        quote={quote}
        isOpen={isA4ModalOpen}
        onClose={() => setIsA4ModalOpen(false)}
      />
    </div>
  );
};
