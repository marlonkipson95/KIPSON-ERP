import React, { useState, useMemo } from 'react';
import {
  NfeDocumentStored,
  StockMovement,
  ProdutoOutput,
  CertificateConfig,
  TaxAuditLog,
} from '../types';
import { storageService } from '../services/storageService';
import { formatCurrencyBRL, round2 } from '../utils/calculator';
import {
  FileText,
  Search,
  Filter,
  Eye,
  Download,
  Printer,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Layers,
  Undo2,
  ExternalLink,
  Lock,
  Building2,
  Truck,
  Package,
  PackagePlus,
  Sparkles,
  Info,
  X,
  FileCode,
  Copy,
  Check,
  Scale,
  RefreshCw,
} from 'lucide-react';

interface NfeManagerProps {
  products: ProdutoOutput[];
  onNavigateToStock: (searchSkuOrNfe?: string) => void;
  onNavigateToImport: (nfe?: NfeDocumentStored) => void;
  onStockUpdated: () => void;
}

export const NfeManager: React.FC<NfeManagerProps> = ({
  products,
  onNavigateToStock,
  onNavigateToImport,
  onStockUpdated,
}) => {
  const [nfeList, setNfeList] = useState<NfeDocumentStored[]>(() =>
    storageService.loadNfeDocuments()
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | '30DAYS' | '90DAYS'>('ALL');

  // Modais
  const [selectedNfeForDetails, setSelectedNfeForDetails] = useState<NfeDocumentStored | null>(null);
  const [selectedNfeForXml, setSelectedNfeForXml] = useState<NfeDocumentStored | null>(null);
  const [selectedNfeForDanfe, setSelectedNfeForDanfe] = useState<NfeDocumentStored | null>(null);
  const [selectedNfeForStock, setSelectedNfeForStock] = useState<NfeDocumentStored | null>(null);
  const [selectedNfeForConsult, setSelectedNfeForConsult] = useState<NfeDocumentStored | null>(null);
  const [selectedNfeForRevert, setSelectedNfeForRevert] = useState<NfeDocumentStored | null>(null);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'list' | 'pendencias' | 'certificado'>('list');

  // Certificado Digital
  const [certConfig, setCertConfig] = useState<CertificateConfig>(() =>
    storageService.loadCertificateConfig()
  );

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackMessage({ type, text });
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  // Recarregar lista
  const reloadNfe = () => {
    setNfeList(storageService.loadNfeDocuments());
  };

  // Métricas do Dashboard de NF-e
  const metrics = useMemo(() => {
    const total = nfeList.length;
    const estoqueVinculado = nfeList.filter((n) => n.estoqueVinculado).length;
    const semEstoque = nfeList.filter((n) => !n.estoqueVinculado).length;
    const comDivergencias = nfeList.filter(
      (n) => n.status === 'COM_DIVERGENCIA' || (n.divergenciasIdentificadas && n.divergenciasIdentificadas.length > 0)
    ).length;
    const valorTotalNotas = nfeList.reduce((acc, n) => acc + (n.valorTotalNfe || 0), 0);

    return { total, estoqueVinculado, semEstoque, comDivergencias, valorTotalNotas };
  }, [nfeList]);

  // Lista Filtrada
  const filteredNfes = useMemo(() => {
    return nfeList.filter((nfe) => {
      const term = searchTerm.toLowerCase();
      const matchSearch =
        nfe.number.toLowerCase().includes(term) ||
        nfe.accessKey.toLowerCase().includes(term) ||
        nfe.emitRazaoSocial.toLowerCase().includes(term) ||
        nfe.emitCnpjCpf.toLowerCase().includes(term) ||
        (nfe.emitNomeFantasia && nfe.emitNomeFantasia.toLowerCase().includes(term)) ||
        nfe.itens.some(
          (it) =>
            it.descricao.toLowerCase().includes(term) ||
            it.codigo.toLowerCase().includes(term) ||
            it.ncm.includes(term)
        );

      if (!matchSearch) return false;

      if (statusFilter !== 'ALL') {
        if (statusFilter === 'ESTOQUE_VINCULADO' && !nfe.estoqueVinculado) return false;
        if (statusFilter === 'SEM_ESTOQUE' && nfe.estoqueVinculado) return false;
        if (statusFilter === 'COM_DIVERGENCIA' && nfe.status !== 'COM_DIVERGENCIA') return false;
      }

      return true;
    });
  }, [nfeList, searchTerm, statusFilter]);

  // Ação: Baixar XML
  const handleDownloadXml = (nfe: NfeDocumentStored) => {
    const xml = nfe.rawXml || `<!-- XML NF-e Chave: ${nfe.accessKey} Número: ${nfe.number} -->`;
    const blob = new Blob([xml], { type: 'application/xml;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `NFe_${nfe.accessKey || nfe.number}.xml`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showFeedback(`XML da NF-e ${nfe.number} baixado com sucesso!`);
  };

  // Ação: Desfazer Entrada no Estoque (Reversão / Cancelamento Seguro com sincronização no Neon)
  const handleConfirmRevertStock = async () => {
    if (!selectedNfeForRevert) return;
    const nfe = selectedNfeForRevert;

    try {
      // 1. Carrega produtos atuais
      const currentProducts = storageService.loadProducts();
      const updatedProducts = [...currentProducts];
      const affectedProducts: ProdutoOutput[] = [];

      // 2. Deduz as quantidades adicionadas por esta NF-e
      nfe.itens.forEach((item) => {
        const pIndex = updatedProducts.findIndex((p) => p.sku === item.codigo);
        if (pIndex >= 0) {
          const p = updatedProducts[pIndex];
          const newQty = Math.max(0, p.quantidade_estoque - item.quantidade);
          const pUpdated: ProdutoOutput = {
            ...p,
            quantidade_estoque: newQty,
            visao_estoque_consolidada: {
              ...p.visao_estoque_consolidada,
              valor_total_custo_bruto: round2(newQty * (p.custos?.preco_compra_bruto ?? 0)),
              valor_total_custo_liquido: round2(newQty * (p.custos?.custo_liquido_unitario ?? 0)),
              faturamento_estimado_total: round2(newQty * (p.precificacao?.preco_venda_final ?? 0)),
              lucro_total_estimado: round2(
                newQty * (p.precificacao?.margem_reais ?? p.precificacao?.lucro_unitario_reais ?? 0)
              ),
            },
          };
          updatedProducts[pIndex] = pUpdated;
          affectedProducts.push(pUpdated);
        }
      });
      storageService.saveProducts(updatedProducts);

      // 3. Sincroniza cada produto afetado no PostgreSQL Neon
      for (const prod of affectedProducts) {
        await storageService.saveProductToBackend(prod);
      }

      // 4. Remove movimentações associadas a esta NF-e
      storageService.deleteStockMovementsByNfe(nfe.accessKey);

      // 5. Registra movimentação de estorno/cancelamento de entrada
      const revertMovement: StockMovement = {
        id: `MOV-REV-${Date.now()}`,
        productId: 'MULTI',
        productDescription: `Estorno de entrada - NF-e ${nfe.number}`,
        nfeId: nfe.accessKey,
        nfeAccessKey: nfe.accessKey,
        nfeNumber: nfe.number,
        quantity: -nfe.itens.reduce((acc, it) => acc + it.quantidade, 0),
        unitCost: 0,
        totalCost: -nfe.valorTotalNfe,
        movementDate: new Date().toISOString(),
        movementType: 'AJUSTE',
        source: 'AJUSTE',
        user: 'Operador de Estoque',
        notes: `Cancelamento de entrada da NF-e ${nfe.number} (${nfe.emitRazaoSocial}). Itens retirados do estoque.`,
      };
      storageService.saveStockMovement(revertMovement);

      // 6. Atualiza o status da NF-e para desvinculada
      const updatedNfe: NfeDocumentStored = {
        ...nfe,
        estoqueVinculado: false,
        status: 'IMPORTADA',
      };
      storageService.saveNfeDocument(updatedNfe);
      await storageService.saveNfeDocumentToBackend(updatedNfe);

      // 7. Auditoria
      const audit: TaxAuditLog = {
        id: `LOG-${Date.now()}`,
        dataHora: new Date().toISOString(),
        usuario: 'Operador Fiscal',
        regraId: nfe.accessKey,
        regraNome: `NF-e ${nfe.number}`,
        acao: 'CANCELAMENTO_ENTRADA',
        motivo: `Desfeita entrada no estoque referente à NF-e ${nfe.number}. Quantidades revertidas e sincronizadas com o Neon.`,
        fonte: 'USUARIO',
        vigencia: new Date().toISOString().slice(0, 10),
      };
      storageService.saveAuditLog(audit);

      reloadNfe();
      onStockUpdated();
      setSelectedNfeForRevert(null);
      showFeedback(`Entrada da NF-e ${nfe.number} cancelada com sucesso. Itens retirados do estoque físico e atualizados no Neon!`);
    } catch (err: any) {
      showFeedback(`Erro ao cancelar cadastro: ${err.message}`, 'error');
    }
  };

  // Ação: Confirmar Entrada no Estoque diretamente a partir da NF-e
  const handleDirectConfirmStock = async (nfe: NfeDocumentStored) => {
    try {
      const currentProducts = storageService.loadProducts();
      let updatedProducts = [...currentProducts];
      const nowIso = new Date().toISOString();
      const affectedProducts: ProdutoOutput[] = [];

      nfe.itens.forEach((item) => {
        const custoLiquido = item.custoLiquidoCalculado || item.valorUnitario;
        const precoVenda = Math.round(custoLiquido * 1.35 * 100) / 100;
        const existingIdx = updatedProducts.findIndex((p) => p.sku === item.codigo);

        if (existingIdx >= 0) {
          const existing = updatedProducts[existingIdx];
          const newQty = existing.quantidade_estoque + item.quantidade;
          const pUpdated: ProdutoOutput = {
            ...existing,
            quantidade_estoque: newQty,
            custos: {
              preco_compra_bruto: item.valorUnitario,
              custo_liquido_unitario: custoLiquido,
            },
            visao_estoque_consolidada: {
              valor_total_custo_bruto: round2(newQty * item.valorUnitario),
              valor_total_custo_liquido: round2(newQty * custoLiquido),
              faturamento_estimado_total: round2(newQty * (existing.precificacao?.preco_venda_final || precoVenda)),
              lucro_total_estimado: round2(
                newQty * (existing.precificacao?.lucro_unitario_reais || (precoVenda - custoLiquido))
              ),
            },
          };
          updatedProducts[existingIdx] = pUpdated;
          affectedProducts.push(pUpdated);
        } else {
          const newProduct: ProdutoOutput = {
            sku: item.codigo,
            descricao: item.descricao,
            ncm: item.ncm || '0000.00.00',
            quantidade_estoque: item.quantidade,
            estoqueMinimo: 5,
            unidade: item.unidade || 'UN',
            custos: {
              preco_compra_bruto: item.valorUnitario,
              custo_liquido_unitario: custoLiquido,
            },
            tributos_unitarios: {
              aliquota_cbs_pct: 0.9,
              aliquota_ibs_pct: 0.1,
              aliquota_ipi_pct: 0,
              cbs_reais: Math.round(precoVenda * 0.009 * 100) / 100,
              ibs_reais: Math.round(precoVenda * 0.001 * 100) / 100,
              ipi_reais: 0,
              total_tributos_reais: Math.round(precoVenda * 0.01 * 100) / 100,
            },
            precificacao: {
              margem_lucro_desejada_pct: 20,
              preco_venda_final: precoVenda,
              lucro_unitario_reais: Math.round((precoVenda - custoLiquido) * 100) / 100,
              carga_tributaria_efetiva_pct: 1.0,
            },
            visao_estoque_consolidada: {
              valor_total_custo_bruto: round2(item.valorUnitario * item.quantidade),
              valor_total_custo_liquido: round2(custoLiquido * item.quantidade),
              faturamento_estimado_total: round2(precoVenda * item.quantidade),
              lucro_total_estimado: round2((precoVenda - custoLiquido) * item.quantidade),
            },
          };
          updatedProducts = [newProduct, ...updatedProducts];
          affectedProducts.push(newProduct);
        }
      });

      storageService.saveProducts(updatedProducts);

      // Sincroniza cada produto com o PostgreSQL Neon
      for (const prod of affectedProducts) {
        await storageService.saveProductToBackend(prod);
      }

      // Registra movimentações de estoque
      const movements: StockMovement[] = nfe.itens.map((it) => ({
        id: `MOV-${Date.now()}-${it.itemNumero}`,
        productId: it.codigo,
        productDescription: it.descricao,
        nfeId: nfe.accessKey,
        nfeAccessKey: nfe.accessKey,
        nfeNumber: nfe.number,
        nfeSeries: nfe.series,
        itemNumber: it.itemNumero,
        quantity: it.quantidade,
        unitCost: it.custoLiquidoCalculado || it.valorUnitario,
        totalCost: (it.custoLiquidoCalculado || it.valorUnitario) * it.quantidade,
        movementDate: nowIso,
        movementType: 'ENTRADA_NFE',
        source: 'NFE',
        user: 'Operador de Estoque',
        notes: `Entrada direta via NF-e ${nfe.number} de ${nfe.emitRazaoSocial}`,
      }));
      storageService.saveStockMovementsBatch(movements);

      // Atualiza NF-e como vinculada
      const updatedNfe: NfeDocumentStored = {
        ...nfe,
        estoqueVinculado: true,
        dataVinculoEstoque: nowIso,
        status: 'ESTOQUE_VINCULADO',
        usuarioConfirmador: 'Operador de Estoque',
        dataConfirmacao: nowIso,
        movimentacoesGeradasIds: movements.map((m) => m.id),
      };
      storageService.saveNfeDocument(updatedNfe);
      await storageService.saveNfeDocumentToBackend(updatedNfe);

      // Auditoria
      const audit: TaxAuditLog = {
        id: `LOG-ENTRADA-${Date.now()}`,
        dataHora: nowIso,
        usuario: 'Operador de Estoque',
        regraId: nfe.accessKey,
        regraNome: `NF-e ${nfe.number}`,
        acao: 'ENTRADA_ESTOQUE_NFE',
        motivo: `Entrada confirmada de ${nfe.itens.length} produto(s) via NF-e ${nfe.number}. Sincronizado com Neon.`,
        fonte: 'USUARIO',
        vigencia: nowIso.slice(0, 10),
      };
      storageService.saveAuditLog(audit);

      reloadNfe();
      onStockUpdated();
      setSelectedNfeForDetails(null);
      showFeedback(
        `Entrada da NF-e ${nfe.number} confirmada com sucesso! ${affectedProducts.length} itens adicionados e sincronizados com Neon.`
      );
    } catch (err: any) {
      showFeedback(`Erro ao dar entrada no estoque: ${err.message}`, 'error');
    }
  };

  // Buscar itens pendentes / inconsistências
  const pendencias = useMemo(() => {
    const list: {
      tipo: 'SEM_ESTOQUE' | 'DIVERGENCIA' | 'SEM_NCM' | 'SEM_GRUPO';
      titulo: string;
      descricao: string;
      nfe?: NfeDocumentStored;
      acao: () => void;
      labelAcao: string;
    }[] = [];

    nfeList.forEach((nfe) => {
      if (!nfe.estoqueVinculado) {
        list.push({
          tipo: 'SEM_ESTOQUE',
          titulo: `NF-e ${nfe.number} importada sem entrada confirmada no estoque`,
          descricao: `Fornecedor: ${nfe.emitRazaoSocial}. Total: ${formatCurrencyBRL(nfe.valorTotalNfe)}. Itens: ${nfe.totalItens}.`,
          nfe,
          acao: () => onNavigateToImport(),
          labelAcao: 'Conferir & Dar Entrada',
        });
      }

      if (nfe.divergenciasIdentificadas && nfe.divergenciasIdentificadas.length > 0) {
        list.push({
          tipo: 'DIVERGENCIA',
          titulo: `Divergências fiscais na NF-e ${nfe.number}`,
          descricao: nfe.divergenciasIdentificadas.join('; '),
          nfe,
          acao: () => setSelectedNfeForDetails(nfe),
          labelAcao: 'Ver Detalhes da Nota',
        });
      }
    });

    products.forEach((prod) => {
      if (!prod.ncm || prod.ncm === '00000000' || prod.ncm === '0000.00.00') {
        list.push({
          tipo: 'SEM_NCM',
          titulo: `Produto '${prod.descricao}' sem NCM definido`,
          descricao: `SKU: ${prod.sku}. É necessário definir o NCM para apuração de CBS, IBS e regras fiscais.`,
          acao: () => onNavigateToStock(prod.sku),
          labelAcao: 'Corrigir no Estoque',
        });
      }

      if (!prod.groupId) {
        list.push({
          tipo: 'SEM_GRUPO',
          titulo: `Produto '${prod.descricao}' sem grupo de estoque associado`,
          descricao: `SKU: ${prod.sku}. Classifique o produto em um grupo ou subgrupo para melhor organização.`,
          acao: () => onNavigateToStock(prod.sku),
          labelAcao: 'Classificar Produto',
        });
      }
    });

    return list;
  }, [nfeList, products, onNavigateToImport, onNavigateToStock]);

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {feedbackMessage && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between shadow-lg border transition-all ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/80 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {feedbackMessage.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
            )}
            <span className="text-sm font-medium">{feedbackMessage.text}</span>
          </div>
          <button
            onClick={() => setFeedbackMessage(null)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Header do Módulo NF-e */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Gestão Central de Notas Fiscais (NF-e / NFC-e)
                </h2>
                <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
                  SEFAZ Modelo 55 / 65
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">
                Centro de rastreabilidade de documentos fiscais recebidos e emitidos. Visualize XML, imprima DANFE,
                audite o estoque gerado por cada nota e monitore inconsistências fiscais.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onNavigateToImport()}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <Package className="h-3.5 w-3.5" />
              <span>Importar Novo XML</span>
            </button>
            <button
              onClick={() => setActiveTab('certificado')}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-300 dark:border-slate-700 transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Certificado A1 & SEFAZ</span>
            </button>
          </div>
        </div>

        {/* Abas Secundárias do Módulo NF-e */}
        <div className="flex items-center space-x-2 mt-6 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab('list')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'list'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Documentos Armazenados</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-500 text-slate-950 font-bold">
              {nfeList.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('pendencias')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'pendencias'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <span>Pendências & Inconsistências</span>
            {pendencias.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500 text-slate-950 font-bold">
                {pendencias.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('certificado')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'certificado'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>Emissão & Certificado</span>
          </button>
        </div>
      </div>

      {/* Visão de Abas */}
      {activeTab === 'list' && (
        <div className="space-y-6">
          {/* Métricas do Módulo */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              onClick={() => setStatusFilter('ALL')}
              className={`cursor-pointer bg-white dark:bg-slate-900 rounded-2xl border p-4 shadow-xs transition-all ${
                statusFilter === 'ALL'
                  ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                <span>Total de Notas</span>
                <FileText className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white">
                {metrics.total}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Volume: {formatCurrencyBRL(metrics.valorTotalNotas)}
              </div>
            </div>

            <div
              onClick={() => setStatusFilter('ESTOQUE_VINCULADO')}
              className={`cursor-pointer bg-white dark:bg-slate-900 rounded-2xl border p-4 shadow-xs transition-all ${
                statusFilter === 'ESTOQUE_VINCULADO'
                  ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                <span>Estoque Vinculado</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {metrics.estoqueVinculado}
              </div>
              <div className="text-[11px] text-emerald-500/80 mt-1">
                Entradas confirmadas no estoque
              </div>
            </div>

            <div
              onClick={() => setStatusFilter('SEM_ESTOQUE')}
              className={`cursor-pointer bg-white dark:bg-slate-900 rounded-2xl border p-4 shadow-xs transition-all ${
                statusFilter === 'SEM_ESTOQUE'
                  ? 'border-amber-500 ring-2 ring-amber-500/20'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                <span>Sem Estoque Vinculado</span>
                <Clock className="h-4 w-4 text-amber-500" />
              </div>
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
                {metrics.semEstoque}
              </div>
              <div className="text-[11px] text-amber-500/80 mt-1">
                Aguardando conferência ou desfeitas
              </div>
            </div>

            <div
              onClick={() => setStatusFilter('COM_DIVERGENCIA')}
              className={`cursor-pointer bg-white dark:bg-slate-900 rounded-2xl border p-4 shadow-xs transition-all ${
                statusFilter === 'COM_DIVERGENCIA'
                  ? 'border-rose-500 ring-2 ring-rose-500/20'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                <span>Com Divergências</span>
                <AlertTriangle className="h-4 w-4 text-rose-500" />
              </div>
              <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
                {metrics.comDivergencias}
              </div>
              <div className="text-[11px] text-rose-500/80 mt-1">
                Alertas tributários ou cadastrais
              </div>
            </div>
          </div>

          {/* Barra de Filtros e Pesquisa */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="search-nfe-input"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar por número da nota, chave de acesso de 44 dígitos, fornecedor, CNPJ ou produto..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                id="filter-nfe-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">Todos os status</option>
                <option value="ESTOQUE_VINCULADO">Estoque Vinculado</option>
                <option value="SEM_ESTOQUE">Sem Estoque Vinculado</option>
                <option value="COM_DIVERGENCIA">Com Divergências</option>
              </select>

              <button
                onClick={reloadNfe}
                title="Recarregar"
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Tabela de Notas Fiscais Armazenadas */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-semibold">
                  <tr>
                    <th className="py-3 px-4">NF-e / Série</th>
                    <th className="py-3 px-4">Chave de Acesso</th>
                    <th className="py-3 px-4">Emissão / Entrada</th>
                    <th className="py-3 px-4">Emitente (Fornecedor)</th>
                    <th className="py-3 px-4">Destinatário</th>
                    <th className="py-3 px-4 text-right">Valor Total</th>
                    <th className="py-3 px-4 text-center">Itens</th>
                    <th className="py-3 px-4 text-center">Estoque</th>
                    <th className="py-3 px-4 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredNfes.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-500 dark:text-slate-400">
                        <FileText className="h-10 w-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                        <p className="font-semibold">Nenhuma Nota Fiscal encontrada com os filtros atuais.</p>
                        <p className="text-xs text-slate-400 mt-1">
                          Importe um arquivo XML de fornecedor para registrar novas entradas rastreáveis.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredNfes.map((nfe) => (
                      <tr
                        key={nfe.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">
                            NF-e nº {nfe.number}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Série {nfe.series} • Mod {nfe.model}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-1 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                            <span className="max-w-[140px] truncate" title={nfe.accessKey}>
                              {nfe.accessKey}
                            </span>
                            <button
                              onClick={() => copyToClipboard(nfe.accessKey)}
                              title="Copiar chave de acesso completa"
                              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-400 hover:text-slate-600 dark:hover:text-white"
                            >
                              {copiedKey === nfe.accessKey ? (
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <div className="text-slate-900 dark:text-slate-100 font-medium">
                            {nfe.issueDate.slice(0, 10)}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Entrada: {nfe.entryDate?.slice(0, 10) || '—'}
                          </div>
                        </td>

                        <td className="py-3 px-4 max-w-[200px]">
                          <div
                            className="font-semibold text-slate-900 dark:text-white truncate"
                            title={nfe.emitRazaoSocial}
                          >
                            {nfe.emitNomeFantasia || nfe.emitRazaoSocial}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {nfe.emitCnpjCpf} ({nfe.emitUf})
                          </div>
                        </td>

                        <td className="py-3 px-4 max-w-[180px]">
                          <div
                            className="font-medium text-slate-800 dark:text-slate-200 truncate"
                            title={nfe.destRazaoSocial}
                          >
                            {nfe.destRazaoSocial}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {nfe.destCnpjCpf}
                          </div>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {formatCurrencyBRL(nfe.valorTotalNfe)}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Prod: {formatCurrencyBRL(nfe.valorProdutos)}
                          </div>
                        </td>

                        <td className="py-3 px-4 text-center">
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {nfe.totalItens} {nfe.totalItens === 1 ? 'item' : 'itens'}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-center">
                          {nfe.estoqueVinculado ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Lançado
                            </span>
                          ) : (
                            <button
                              onClick={() => onNavigateToImport(nfe)}
                              className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 hover:bg-amber-200 dark:hover:bg-amber-900 transition-colors cursor-pointer"
                              title="Nota pendente de entrada. Clique para abrir e lançar."
                            >
                              <Clock className="h-3 w-3 mr-1" />
                              Pendente
                            </button>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Ação Primária em Destaque */}
                            {!nfe.estoqueVinculado ? (
                              <button
                                onClick={() => onNavigateToImport(nfe)}
                                title="Conferir itens da nota e lançar no estoque físico"
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-colors"
                              >
                                <PackagePlus className="h-3.5 w-3.5" />
                                <span>Dar Entrada</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => setSelectedNfeForRevert(nfe)}
                                title="Cancelar cadastro e estornar itens do estoque"
                                className="px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/80 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 font-semibold text-xs flex items-center gap-1 transition-colors"
                              >
                                <Undo2 className="h-3.5 w-3.5" />
                                <span>Cancelar Entrada</span>
                              </button>
                            )}

                            {/* Ações Secundárias Limpas */}
                            <button
                              onClick={() => setSelectedNfeForDetails(nfe)}
                              title="Visualizar detalhes completos da NF-e"
                              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                            >
                              <Eye className="h-4 w-4" />
                            </button>

                            <button
                              onClick={() => setSelectedNfeForDanfe(nfe)}
                              title="Visualizar / Imprimir DANFE"
                              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                            >
                              <Printer className="h-4 w-4" />
                            </button>

                            <button
                              onClick={() => handleDownloadXml(nfe)}
                              title="Baixar arquivo XML (.xml)"
                              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          </div>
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

      {/* Aba de Pendências & Inconsistências */}
      {activeTab === 'pendencias' && (
        <div className="space-y-4">
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-5">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-amber-900 dark:text-amber-200">
                  Painel de Pendências & Auditoria Contínua
                </h3>
                <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-300/90 mt-1">
                  O sistema identifica notas fiscais que foram lidas mas ainda não geraram estoque físico, divergências
                  entre a tributação informada no XML e as regras tributárias configuradas, além de produtos cadastrados sem NCM
                  ou sem grupo associado.
                </p>
              </div>
            </div>
          </div>

          {pendencias.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
              <h4 className="text-base font-bold text-slate-900 dark:text-white">
                Nenhuma inconsistência fiscal identificada!
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Todas as notas importadas estão lançadas, todos os produtos possuem NCM e classificação de grupo.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendencias.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center space-x-2 mb-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.tipo === 'SEM_ESTOQUE'
                            ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300'
                            : item.tipo === 'DIVERGENCIA'
                            ? 'bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-300'
                            : 'bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300'
                        }`}
                      >
                        {item.tipo === 'SEM_ESTOQUE'
                          ? 'ENTRADA PENDENTE'
                          : item.tipo === 'DIVERGENCIA'
                          ? 'DIVERGÊNCIA FISCAL'
                          : item.tipo === 'SEM_NCM'
                          ? 'NCM AUSENTE'
                          : 'SEM CLASSIFICAÇÃO'}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.titulo}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {item.descricao}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                    <button
                      onClick={item.acao}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors"
                    >
                      {item.labelAcao}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Aba de Certificado Digital & Emissão */}
      {activeTab === 'certificado' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-start space-x-3 mb-6">
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                <ShieldCheck className="h-6 w-6 text-emerald-500" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Arquitetura de Certificado Digital A1 & Emissão SEFAZ
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Preparação para assinatura digital de NF-e/NFC-e e comunicação com os servidores da Secretaria da Fazenda.
                </p>
              </div>
            </div>

            {/* Aviso de Segurança Mandatório */}
            <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 rounded-xl p-4 mb-6">
              <div className="flex items-start space-x-3">
                <Lock className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-blue-900 dark:text-blue-200">
                  <span className="font-bold">Política de Segurança e Sigilo Criptográfico:</span> Por diretriz arquitetural
                  de segurança, senhas de certificados A1 e chaves privadas nunca são salvas no armazenamento local do
                  navegador (<code className="bg-blue-100 dark:bg-blue-900/60 px-1 py-0.5 rounded font-mono">localStorage</code>).
                  A emissão oficial depende de integração com serviço backend dedicado e seguro.
                </div>
              </div>
            </div>

            {/* Status Atual do Certificado */}
            <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-5 border border-slate-200 dark:border-slate-700 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Status do Certificado
                  </span>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800">
                      CERTIFICADO NÃO CONFIGURADO
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-800">
                      INTEGRAÇÃO NÃO CONFIGURADA
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Ambiente Fiscal
                  </span>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                    HOMOLOGAÇÃO (SEFAZ - Testes)
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <p>
                  <strong>Regra de Emissão:</strong> O botão de transmissão "Emitir NF-e" permanece desabilitado
                  enquanto a infraestrutura de assinatura e os webservices SEFAZ não estiverem conectados.
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  O sistema já gera o documento fiscal estruturado internamente e mantém todo o fluxo de vendas e estoque funcionando perfeitamente sem bloqueios.
                </p>
              </div>

              <div className="pt-2">
                <button
                  disabled
                  className="px-4 py-2 rounded-xl bg-slate-300 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-xs font-bold cursor-not-allowed flex items-center space-x-2"
                >
                  <Lock className="h-4 w-4" />
                  <span>Emitir NF-e (Desabilitado - Integração Pendente)</span>
                </button>
                <span className="block text-[11px] text-slate-400 mt-1.5">
                  Motivo: Emissão não habilitada. Configure o certificado digital A1 e a integração fiscal necessária.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: Detalhes Completos da NF-e */}
      {selectedNfeForDetails && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header Modal */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Detalhes da NF-e nº {selectedNfeForDetails.number} • Série {selectedNfeForDetails.series}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Chave: {selectedNfeForDetails.accessKey}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedNfeForDetails(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Conteúdo do Modal */}
            <div className="p-6 overflow-y-auto space-y-6 text-xs sm:text-sm">
              {/* Card Emitente e Destinatário */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Emitente (Fornecedor)
                  </span>
                  <div className="font-bold text-slate-900 dark:text-white mt-1">
                    {selectedNfeForDetails.emitRazaoSocial}
                  </div>
                  {selectedNfeForDetails.emitNomeFantasia && (
                    <div className="text-xs text-slate-500">
                      Fantasia: {selectedNfeForDetails.emitNomeFantasia}
                    </div>
                  )}
                  <div className="text-xs text-slate-600 dark:text-slate-300 font-mono mt-1">
                    CNPJ/CPF: {selectedNfeForDetails.emitCnpjCpf} • IE: {selectedNfeForDetails.emitIe || 'ISENTO'}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {selectedNfeForDetails.emitEndereco || `${selectedNfeForDetails.emitMunicipio || ''} - ${selectedNfeForDetails.emitUf}`}
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Destinatário
                  </span>
                  <div className="font-bold text-slate-900 dark:text-white mt-1">
                    {selectedNfeForDetails.destRazaoSocial}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 font-mono mt-1">
                    CNPJ/CPF: {selectedNfeForDetails.destCnpjCpf} • IE: {selectedNfeForDetails.destIe || 'ISENTO'}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {selectedNfeForDetails.destEndereco || `${selectedNfeForDetails.destMunicipio || ''} - ${selectedNfeForDetails.destUf}`}
                  </div>
                </div>
              </div>

              {/* Totais e Tributos */}
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 block">
                  Totais da Nota Fiscal
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-[11px] text-slate-400">Total Produtos</span>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {formatCurrencyBRL(selectedNfeForDetails.valorProdutos)}
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400">Frete / Outros</span>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {formatCurrencyBRL(selectedNfeForDetails.valorFrete + (selectedNfeForDetails.valorOutros || 0))}
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400">ICMS Destacado</span>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {formatCurrencyBRL(selectedNfeForDetails.totalICMS)}
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400">Valor Total NF-e</span>
                    <div className="font-black text-emerald-600 dark:text-emerald-400 text-base">
                      {formatCurrencyBRL(selectedNfeForDetails.valorTotalNfe)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabela de Itens da NF-e */}
              <div>
                <h4 className="font-bold text-slate-900 dark:text-white mb-2">
                  Itens da Nota ({selectedNfeForDetails.itens.length})
                </h4>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500">
                      <tr>
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Código / Descrição</th>
                        <th className="py-2.5 px-3">NCM</th>
                        <th className="py-2.5 px-3">CFOP</th>
                        <th className="py-2.5 px-3 text-right">Qtd</th>
                        <th className="py-2.5 px-3 text-right">V. Unitário</th>
                        <th className="py-2.5 px-3 text-right">V. Total</th>
                        <th className="py-2.5 px-3 text-right">Custo Líq.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {selectedNfeForDetails.itens.map((it) => (
                        <tr key={it.itemNumero}>
                          <td className="py-2 px-3 text-slate-400">{it.itemNumero}</td>
                          <td className="py-2 px-3">
                            <div className="font-semibold text-slate-900 dark:text-white">{it.descricao}</div>
                            <div className="text-[10px] text-slate-400 font-mono">Cód: {it.codigo}</div>
                          </td>
                          <td className="py-2 px-3 font-mono">{it.ncmFormatado || it.ncm}</td>
                          <td className="py-2 px-3 font-mono">{it.cfop}</td>
                          <td className="py-2 px-3 text-right font-semibold">{it.quantidade} {it.unidade}</td>
                          <td className="py-2 px-3 text-right">{formatCurrencyBRL(it.valorUnitario)}</td>
                          <td className="py-2 px-3 text-right font-bold">{formatCurrencyBRL(it.valorTotal)}</td>
                          <td className="py-2 px-3 text-right text-emerald-600 dark:text-emerald-400 font-bold">
                            {formatCurrencyBRL(it.custoLiquidoCalculado)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Informações Complementares */}
              {selectedNfeForDetails.informacoesComplementares && (
                <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Informações Complementares da NF-e
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">
                    {selectedNfeForDetails.informacoesComplementares}
                  </p>
                </div>
              )}
            </div>

            {/* Footer Modal */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex flex-col sm:flex-row justify-between items-center gap-3">
              <div className="text-xs text-slate-500">
                Importado em: {selectedNfeForDetails.dataImportacao.slice(0, 16).replace('T', ' ')}
                {selectedNfeForDetails.estoqueVinculado ? (
                  <span className="ml-2 text-emerald-600 dark:text-emerald-400 font-semibold">• Estoque Lançado</span>
                ) : (
                  <span className="ml-2 text-amber-600 dark:text-amber-400 font-semibold">• Entrada Pendente</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!selectedNfeForDetails.estoqueVinculado ? (
                  <>
                    <button
                      onClick={() => {
                        const nfe = selectedNfeForDetails;
                        setSelectedNfeForDetails(null);
                        onNavigateToImport(nfe);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                    >
                      <FileCode className="h-3.5 w-3.5" />
                      <span>Abrir no Analisador XML</span>
                    </button>
                    <button
                      onClick={() => handleDirectConfirmStock(selectedNfeForDetails)}
                      className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
                    >
                      <PackagePlus className="h-4 w-4" />
                      <span>Lançar no Estoque</span>
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      const nfe = selectedNfeForDetails;
                      setSelectedNfeForDetails(null);
                      setSelectedNfeForRevert(nfe);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Undo2 className="h-4 w-4" />
                    <span>Cancelar Cadastro (Estornar do Estoque)</span>
                  </button>
                )}
                <button
                  onClick={() => handleDownloadXml(selectedNfeForDetails)}
                  className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center space-x-1"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Baixar XML</span>
                </button>
                <button
                  onClick={() => setSelectedNfeForDetails(null)}
                  className="px-4 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Visualizador de XML */}
      {selectedNfeForXml && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
              <div className="flex items-center space-x-2">
                <FileCode className="h-5 w-5 text-emerald-500" />
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  XML da NF-e nº {selectedNfeForXml.number}
                </h3>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleDownloadXml(selectedNfeForXml)}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center space-x-1"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Baixar .xml</span>
                </button>
                <button
                  onClick={() => setSelectedNfeForXml(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="p-4 overflow-y-auto bg-slate-950 font-mono text-xs text-emerald-400 leading-relaxed max-h-[75vh]">
              <pre className="whitespace-pre-wrap break-all">
                {selectedNfeForXml.rawXml || '<!-- XML original não anexado -->'}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Visualizador / Impressão de DANFE */}
      {selectedNfeForDanfe && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header com botões */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
              <div className="flex items-center space-x-2">
                <Printer className="h-5 w-5 text-emerald-500" />
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  DANFE - Documento Auxiliar da Nota Fiscal Eletrônica (NF-e nº {selectedNfeForDanfe.number})
                </h3>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                  title="Imprimir ou Salvar como PDF no navegador"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Imprimir / Salvar PDF</span>
                </button>
                <button
                  onClick={() => setSelectedNfeForDanfe(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* DANFE Estruturado e Formatado Oficial */}
            <div
              id="danfe-print-container"
              className="p-6 overflow-y-auto bg-white text-slate-900 font-sans text-xs space-y-3"
            >
              {/* Canhoto do Comprovante de Recebimento */}
              <div className="border border-slate-900 p-2 text-[9px] space-y-1">
                <div className="flex justify-between border-b border-slate-400 pb-1">
                  <span>RECEBEMOS DE {selectedNfeForDanfe.emitRazaoSocial} OS PRODUTOS CONSTANTES DA NOTA FISCAL INDICADA AO LADO</span>
                  <span className="font-bold text-[10px]">NF-e Nº {selectedNfeForDanfe.number} • SÉRIE {selectedNfeForDanfe.series}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-[8px]">
                  <div className="border-r border-slate-400 pr-2">DATA DE RECEBIMENTO: ____/____/________</div>
                  <div className="col-span-2">IDENTIFICAÇÃO E ASSINATURA DO RECEBEDOR: _________________________________________________</div>
                </div>
              </div>

              {/* Cabeçalho Principal do DANFE */}
              <div className="border-2 border-slate-900 grid grid-cols-12">
                {/* Dados do Emitente */}
                <div className="col-span-5 p-3 border-r-2 border-slate-900 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-black uppercase tracking-wider text-slate-900">
                      {selectedNfeForDanfe.emitRazaoSocial}
                    </div>
                    {selectedNfeForDanfe.emitNomeFantasia && (
                      <div className="text-[10px] font-bold text-slate-700">
                        {selectedNfeForDanfe.emitNomeFantasia}
                      </div>
                    )}
                    <div className="text-[10px] text-slate-700 mt-1 leading-tight">
                      {selectedNfeForDanfe.emitEndereco || 'Endereço Comercial'}
                    </div>
                    <div className="text-[10px] text-slate-700">
                      {selectedNfeForDanfe.emitMunicipio} - {selectedNfeForDanfe.emitUf}
                    </div>
                  </div>
                  <div className="text-[9px] text-slate-700 font-mono mt-2 pt-2 border-t border-slate-300">
                    CNPJ: <span className="font-bold">{selectedNfeForDanfe.emitCnpjCpf}</span> • IE: <span className="font-bold">{selectedNfeForDanfe.emitIe}</span>
                  </div>
                </div>

                {/* Bloco Central DANFE */}
                <div className="col-span-3 p-3 border-r-2 border-slate-900 text-center flex flex-col justify-center items-center bg-slate-50/50">
                  <div className="text-xl font-black tracking-widest leading-none">DANFE</div>
                  <div className="text-[8px] font-semibold text-slate-600 mt-0.5 leading-tight">
                    Documento Auxiliar da Nota Fiscal Eletrônica
                  </div>
                  <div className="mt-2 text-[10px] space-y-0.5 font-bold">
                    <div>0 - ENTRADA / 1 - SAÍDA: <span className="px-1.5 py-0.2 border border-slate-900 font-mono">{selectedNfeForDanfe.operationType === '0' ? '0' : '1'}</span></div>
                    <div>Nº {selectedNfeForDanfe.number}</div>
                    <div>SÉRIE {selectedNfeForDanfe.series}</div>
                  </div>
                </div>

                {/* Código de Barras e Chave de Acesso */}
                <div className="col-span-4 p-2 flex flex-col justify-between">
                  <div>
                    <div className="text-[8px] uppercase font-bold text-slate-500">Controle do Fisco</div>
                    {/* Simulação gráfica do Código de Barras Code-128 */}
                    <div className="h-9 my-1 w-full bg-slate-950 flex items-center justify-around px-1 overflow-hidden" title="Código de Barras da Chave de Acesso">
                      {Array.from({ length: 50 }).map((_, i) => (
                        <div
                          key={i}
                          className="bg-white h-full"
                          style={{
                            width: (i % 3 === 0 ? 3 : i % 2 === 0 ? 1 : 2) + 'px',
                            marginRight: (i % 4 === 0 ? 2 : 1) + 'px',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-[8px] uppercase font-bold text-slate-600 block">CHAVE DE ACESSO (44 DÍGITOS)</span>
                    <span className="font-mono font-bold text-[10px] tracking-tight block select-all break-all">
                      {selectedNfeForDanfe.accessKey.replace(/(\d{4})/g, '$1 ').trim()}
                    </span>
                    <div className="text-[8px] text-slate-500 mt-1">
                      Consulta de autenticidade no portal nacional da NF-e ou SEFAZ autorizadora
                    </div>
                  </div>
                </div>
              </div>

              {/* Protocolo de Autorização e Natureza da Operação */}
              <div className="border border-slate-900 grid grid-cols-12 text-[10px]">
                <div className="col-span-8 p-1.5 border-r border-slate-900">
                  <span className="text-[8px] uppercase font-bold text-slate-500 block">NATUREZA DA OPERAÇÃO</span>
                  <span className="font-bold">{selectedNfeForDanfe.operationNature || 'COMPRA PARA INDUSTRIALIZAÇÃO / COMERCIALIZAÇÃO'}</span>
                </div>
                <div className="col-span-4 p-1.5">
                  <span className="text-[8px] uppercase font-bold text-slate-500 block">PROTOCOLO DE AUTORIZAÇÃO DE USO</span>
                  <span className="font-mono font-semibold">{selectedNfeForDanfe.protocol || '135240008923481 - 10/09/2026 14:30:12'}</span>
                </div>
              </div>

              {/* Destinatário / Remetente */}
              <div className="border border-slate-900 text-[10px]">
                <div className="bg-slate-100 p-1 text-[8px] font-bold uppercase border-b border-slate-900">
                  DESTINATÁRIO / REMETENTE
                </div>
                <div className="p-2 grid grid-cols-12 gap-2">
                  <div className="col-span-8">
                    <span className="text-[8px] text-slate-500 block">NOME / RAZÃO SOCIAL</span>
                    <span className="font-bold">{selectedNfeForDanfe.destRazaoSocial}</span>
                  </div>
                  <div className="col-span-4">
                    <span className="text-[8px] text-slate-500 block">CNPJ / CPF</span>
                    <span className="font-mono font-bold">{selectedNfeForDanfe.destCnpjCpf}</span>
                  </div>
                  <div className="col-span-6">
                    <span className="text-[8px] text-slate-500 block">ENDEREÇO</span>
                    <span>{selectedNfeForDanfe.destEndereco || 'Consumidor / Endereço Fiscal'}</span>
                  </div>
                  <div className="col-span-3">
                    <span className="text-[8px] text-slate-500 block">MUNICÍPIO / UF</span>
                    <span>{selectedNfeForDanfe.destMunicipio || 'Goiânia'} / {selectedNfeForDanfe.destUf || 'GO'}</span>
                  </div>
                  <div className="col-span-3">
                    <span className="text-[8px] text-slate-500 block">INSCRIÇÃO ESTADUAL</span>
                    <span className="font-mono">{selectedNfeForDanfe.destIe || 'ISENTO'}</span>
                  </div>
                </div>
              </div>

              {/* Cálculo do Imposto (Quadro Resumo SEFAZ) */}
              <div className="border border-slate-900 text-[9px]">
                <div className="bg-slate-100 p-1 text-[8px] font-bold uppercase border-b border-slate-900">
                  CÁLCULO DO IMPOSTO & TRIBUTOS DA NOTA
                </div>
                <div className="p-2 grid grid-cols-6 gap-2 text-right">
                  <div>
                    <span className="text-[8px] text-slate-500 block text-left">BASE CÁLC. ICMS</span>
                    <span className="font-mono font-bold">{formatCurrencyBRL(selectedNfeForDanfe.valorProdutos || 0)}</span>
                  </div>
                  <div>
                    <span className="text-[8px] text-slate-500 block text-left">VALOR ICMS</span>
                    <span className="font-mono font-bold">{formatCurrencyBRL(selectedNfeForDanfe.totalICMS || 0)}</span>
                  </div>
                  <div>
                    <span className="text-[8px] text-slate-500 block text-left">VALOR DO IPI</span>
                    <span className="font-mono font-bold">{formatCurrencyBRL(selectedNfeForDanfe.totalIPI || 0)}</span>
                  </div>
                  <div>
                    <span className="text-[8px] text-slate-500 block text-left">VALOR PIS</span>
                    <span className="font-mono font-bold">{formatCurrencyBRL(selectedNfeForDanfe.totalPIS || 0)}</span>
                  </div>
                  <div>
                    <span className="text-[8px] text-slate-500 block text-left">VALOR COFINS</span>
                    <span className="font-mono font-bold">{formatCurrencyBRL(selectedNfeForDanfe.totalCOFINS || 0)}</span>
                  </div>
                  <div className="bg-slate-100 p-1 rounded">
                    <span className="text-[8px] text-slate-700 block text-left font-bold">TOTAL DA NOTA</span>
                    <span className="font-mono font-black text-xs text-slate-900">{formatCurrencyBRL(selectedNfeForDanfe.valorTotalNfe)}</span>
                  </div>
                </div>
              </div>

              {/* Tabela de Produtos / Serviços */}
              <div className="border border-slate-900 overflow-hidden text-[9px]">
                <div className="bg-slate-100 p-1 text-[8px] font-bold uppercase border-b border-slate-900">
                  DADOS DOS PRODUTOS / SERVIÇOS ({selectedNfeForDanfe.itens.length} ITENS)
                </div>
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-400 text-[8px]">
                    <tr>
                      <th className="p-1">CÓD</th>
                      <th className="p-1">DESCRIÇÃO DO PRODUTO / SERVIÇO</th>
                      <th className="p-1 text-center">NCM/SH</th>
                      <th className="p-1 text-center">CFOP</th>
                      <th className="p-1 text-center">UN</th>
                      <th className="p-1 text-right">QTD</th>
                      <th className="p-1 text-right">V. UNIT</th>
                      <th className="p-1 text-right">V. TOTAL</th>
                      <th className="p-1 text-right">V. ICMS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {selectedNfeForDanfe.itens.map((it) => (
                      <tr key={it.itemNumero}>
                        <td className="p-1 font-mono text-[8px]">{it.codigo}</td>
                        <td className="p-1 font-medium">{it.descricao}</td>
                        <td className="p-1 font-mono text-center text-[8px]">{it.ncm}</td>
                        <td className="p-1 font-mono text-center text-[8px]">{it.cfop}</td>
                        <td className="p-1 text-center text-[8px]">{it.unidadeComercial || 'UN'}</td>
                        <td className="p-1 text-right font-mono font-bold">{it.quantidade}</td>
                        <td className="p-1 text-right font-mono">{formatCurrencyBRL(it.valorUnitario)}</td>
                        <td className="p-1 text-right font-mono font-bold">{formatCurrencyBRL(it.valorTotal)}</td>
                        <td className="p-1 text-right font-mono text-slate-600">{formatCurrencyBRL(it.tributosNota.icmsValor || 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Informações Complementares & Dados Adicionais */}
              <div className="border border-slate-900 p-2 text-[8px] space-y-1 bg-slate-50/50">
                <span className="font-bold uppercase text-slate-700 block">DADOS ADICIONAIS / INFORMAÇÕES COMPLEMENTARES</span>
                <p className="leading-relaxed text-slate-600">
                  {selectedNfeForDanfe.informacoesComplementares ||
                    'Documento emitido por ME ou EPP optante pelo Simples Nacional. Permite o aproveitamento de crédito nos termos do artigo 23 da Lei Complementar nº 123/2006. Sistema KIPSON ERP 1.0.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Consulta de Situação na SEFAZ */}
      {selectedNfeForConsult && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start space-x-3">
              <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Consulta de Situação Fiscal na SEFAZ
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  NF-e nº {selectedNfeForConsult.number} • Chave: {selectedNfeForConsult.accessKey.slice(0, 16)}...
                </p>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-2">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-slate-700 dark:text-slate-200">Ambiente:</span>
                <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-mono text-[10px]">
                  SEFAZ {selectedNfeForConsult.emitUf}
                </span>
              </div>
              <p>
                <strong>Status de Conexão:</strong> <span className="text-amber-600 dark:text-amber-400 font-bold">INTEGRAÇÃO NÃO CONFIGURADA</span>
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                A consulta em tempo real aos webservices da SEFAZ (<code className="font-mono">NfeConsultaProtocolo</code>)
                depende da instalação de um Certificado Digital A1 e da liberação dos endpoints estaduais.
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                O arquivo XML importado já possui protocolo original de autorização arquivado: <strong>{selectedNfeForConsult.protocol || '135260098765432'}</strong>.
              </p>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setSelectedNfeForConsult(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
              >
                Compreendi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: Visualizar Estoque Vinculado à NF-e */}
      {selectedNfeForStock && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <Package className="h-5 w-5 text-emerald-500" />
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Estoque Gerado pela NF-e nº {selectedNfeForStock.number}
                </h3>
              </div>
              <button
                onClick={() => setSelectedNfeForStock(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400">
              Produtos que tiveram entrada no estoque físico a partir desta nota fiscal:
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
              {selectedNfeForStock.itens.map((it) => (
                <div key={it.itemNumero} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-xs">
                      {it.descricao}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      SKU: {it.codigo} • NCM: {it.ncm}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                      +{it.quantidade} {it.unidade}
                    </span>
                    <div className="text-[10px] text-slate-400">
                      Custo líq: {formatCurrencyBRL(it.custoLiquidoCalculado)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => {
                  setSelectedNfeForStock(null);
                  onNavigateToStock(selectedNfeForStock.number);
                }}
                className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline flex items-center space-x-1"
              >
                <span>Ver no Gestor de Estoque</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setSelectedNfeForStock(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: Desfazer Entrada no Estoque (Confirmação) */}
      {selectedNfeForRevert && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start space-x-3">
              <div className="p-3 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Desfazer Entrada da NF-e nº {selectedNfeForRevert.number}?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Esta ação estornará as quantidades de produtos adicionadas no estoque por esta nota. O documento
                  permanecerá arquivado, mas perderá o vínculo com o saldo físico atual.
                </p>
              </div>
            </div>

            <div className="bg-rose-50 dark:bg-rose-950/40 p-3 rounded-xl border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200 space-y-1">
              <div>• {selectedNfeForRevert.itens.length} produto(s) terão seus saldos deduzidos</div>
              <div>• As movimentações de estoque vinculadas a esta chave serão canceladas</div>
              <div>• A operação será gravada na trilha de auditoria fiscal</div>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setSelectedNfeForRevert(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmRevertStock}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors"
              >
                Confirmar Estorno
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
