import React, { useState, useRef, useEffect } from 'react';
import { parseNfeXml, convertNfeStoredToParsedData } from '../utils/xmlNfeParser';
import {
  NfeParsedData,
  NfeItemImportado,
  ProdutoOutput,
  NfeDocumentStored,
  StockMovement,
  TaxAuditLog,
} from '../types';
import { calcularProdutoFiscal, formatCurrencyBRL, round2 } from '../utils/calculator';
import { storageService } from '../services/storageService';
import {
  FileCode,
  UploadCloud,
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  PackagePlus,
  ArrowRight,
  Calculator,
  Eye,
  Trash2,
  Layers,
  Sparkles,
  HelpCircle,
  FileText,
  ShieldCheck,
  Undo2,
  Clock,
  ArrowLeft,
  RefreshCw,
  Printer,
  X,
} from 'lucide-react';

interface NfeXmlImporterProps {
  initialNfe?: NfeDocumentStored | null;
  onClearInitialNfe?: () => void;
  onImportProductsToStock: (produtos: ProdutoOutput[]) => void;
  onSendToSimulator: (produto: ProdutoOutput) => void;
  onNavigateToNfeManager?: () => void;
  onStockUpdated?: () => void;
}

export const NfeXmlImporter: React.FC<NfeXmlImporterProps> = ({
  initialNfe,
  onClearInitialNfe,
  onImportProductsToStock,
  onSendToSimulator,
  onNavigateToNfeManager,
  onStockUpdated,
}) => {
  const [xmlContent, setXmlContent] = useState<string>('');
  const [parsedData, setParsedData] = useState<NfeParsedData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [selectedItemIndexes, setSelectedItemIndexes] = useState<number[]>([]);
  const [targetMarginPct, setTargetMarginPct] = useState<number>(20.0);
  const [successImportCount, setSuccessImportCount] = useState<number | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showDanfeModal, setShowDanfeModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [pendingNfes, setPendingNfes] = useState<NfeDocumentStored[]>(() => {
    return storageService.loadNfeDocuments().filter((doc) => !doc.estoqueVinculado);
  });

  const refreshPendingNfes = () => {
    setPendingNfes(storageService.loadNfeDocuments().filter((doc) => !doc.estoqueVinculado));
  };

  // Carrega NF-e inicial recebida via navegação externa (ex: NfeManager)
  useEffect(() => {
    if (initialNfe) {
      loadStoredNfe(initialNfe);
    }
  }, [initialNfe]);

  // Carrega uma nota fiscal armazenada convertendo-a em parsedData
  const loadStoredNfe = (nfeDoc: NfeDocumentStored) => {
    const parsed = convertNfeStoredToParsedData(nfeDoc);
    setParsedData(parsed);
    setXmlContent(nfeDoc.rawXml || '');
    setFileName(`NF-e_${nfeDoc.number || 'sem-numero'}.xml`);
    setErrorMessage(null);
    setSelectedItemIndexes(parsed.itens.map((_, idx) => idx));

    if (nfeDoc.estoqueVinculado) {
      setDuplicateWarning(
        `Esta NF-e nº ${nfeDoc.number} já foi lançada no estoque em ${
          nfeDoc.dataVinculoEstoque ? new Date(nfeDoc.dataVinculoEstoque).toLocaleDateString('pt-BR') : 'data anterior'
        }. Se necessário, utilize o botão "Cancelar Cadastro (Estornar do Estoque)" abaixo para reverter a quantidade.`
      );
    } else {
      setDuplicateWarning(
        `NF-e nº ${nfeDoc.number} (Pendente de Entrada). Você pode conferir os tributos, ajustar margens e clicar em "Confirmar Entrada no Estoque".`
      );
    }
  };

  // Processa texto XML
  const processXml = (content: string, name = 'arquivo.xml') => {
    setXmlContent(content);
    setFileName(name);
    setSuccessImportCount(null);
    setDuplicateWarning(null);

    const result = parseNfeXml(content);
    if (result.success && result.data) {
      setParsedData(result.data);
      setErrorMessage(null);
      // Seleciona todos os itens por padrão
      setSelectedItemIndexes(result.data.itens.map((_, idx) => idx));

      // 1. Verifica duplicidade de chave de acesso
      const existingDoc = storageService.findNfeByAccessKey(result.data.chaveAcesso);
      if (existingDoc) {
        if (existingDoc.estoqueVinculado) {
          setDuplicateWarning(
            `Atenção: A NF-e nº ${result.data.numeroNF} (Chave: ${result.data.chaveAcesso.slice(0, 15)}...) já foi importada anteriormente e seu estoque já foi lançado. Uma nova importação atualizará as referências.`
          );
        } else {
          setDuplicateWarning(
            `Aviso: Esta NF-e nº ${result.data.numeroNF} já consta no histórico de notas importadas, aguardando confirmação de entrada.`
          );
        }
      }

      // 2. Salva ou atualiza a NF-e no banco de dados de notas (documento permanente)
      const nfeToStore: NfeDocumentStored = {
        id: result.data.chaveAcesso,
        accessKey: result.data.chaveAcesso,
        number: result.data.numeroNF,
        series: result.data.serie,
        model: result.data.modelo,
        issueDate: result.data.dataEmissao,
        entryDate: result.data.dataSaidaEntrada || new Date().toISOString(),
        operationNature: result.data.naturezaOperacao,
        operationType: result.data.tipoOperacao || '0',
        status: existingDoc?.estoqueVinculado ? 'ESTOQUE_VINCULADO' : 'IMPORTADA',
        ambiente: result.data.ambiente || 'PRODUCAO',
        protocol: result.data.protocolo || '',
        versionXml: result.data.versaoXml || '4.00',

        emitCnpjCpf: result.data.emitente.cnpjCpf,
        emitRazaoSocial: result.data.emitente.razaoSocial,
        emitNomeFantasia: result.data.emitente.nomeFantasia,
        emitIe: result.data.emitente.ie,
        emitUf: result.data.emitente.uf,
        emitMunicipio: result.data.emitente.municipio,
        emitEndereco: result.data.emitente.endereco,
        emitCrt: result.data.emitente.crt,

        destCnpjCpf: result.data.destinatario.cnpjCpf,
        destRazaoSocial: result.data.destinatario.razaoSocial,
        destIe: result.data.destinatario.ie,
        destUf: result.data.destinatario.uf,
        destMunicipio: result.data.destinatario.municipio,
        destEndereco: result.data.destinatario.endereco,

        transporteModalidade: result.data.transporte?.modalidade,
        transportadoraNome: result.data.transporte?.transportadoraNome,
        transportadoraCnpj: result.data.transporte?.transportadoraCnpj,
        transportePlaca: result.data.transporte?.placa,
        transporteUf: result.data.transporte?.uf,
        transporteVolumes: result.data.transporte?.volumes,
        transportePeso: result.data.transporte?.peso,

        valorProdutos: result.data.totais.valorProdutos,
        valorFrete: result.data.totais.valorFrete,
        valorSeguro: result.data.totais.valorSeguro || 0,
        valorDesconto: result.data.totais.valorDesconto,
        valorOutros: result.data.totais.valorOutros || 0,
        valorTotalNfe: result.data.totais.valorNota,
        totalIPI: result.data.totais.totalIPI,
        totalPIS: result.data.totais.totalPIS,
        totalCOFINS: result.data.totais.totalCOFINS,
        totalICMS: result.data.totais.totalICMS,
        totalCBS: result.data.totais.totalCBS || 0,
        totalIBS: result.data.totais.totalIBS || 0,

        informacoesComplementares: result.data.informacoesAdicionais?.infCpl,
        totalItens: result.data.itens.length,
        itens: result.data.itens,
        rawXml: result.data.rawXml,

        estoqueVinculado: existingDoc ? existingDoc.estoqueVinculado : false,
        usuarioImportador: 'Operador de Compras',
        dataImportacao: new Date().toISOString(),
      };
      storageService.saveNfeDocument(nfeToStore);
      refreshPendingNfes();
    } else {
      setParsedData(null);
      setErrorMessage(
        result.errorMessage ||
          'Formato XML inválido. Por favor, coloque um arquivo XML de Nota Fiscal (NF-e/NFC-e) válido.'
      );
    }
  };

  // Leitura de arquivo via input
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      processXml(text, file.name);
    };
    reader.onerror = () => {
      setErrorMessage('Erro ao ler o arquivo selecionado no seu dispositivo.');
    };
    reader.readAsText(file);
    // Limpa o input para permitir selecionar o mesmo arquivo novamente
    e.target.value = '';
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        processXml(text, file.name);
      };
      reader.readAsText(file);
    }
  };



  // Limpar
  const handleClear = () => {
    setXmlContent('');
    setParsedData(null);
    setErrorMessage(null);
    setDuplicateWarning(null);
    setFileName('');
    setSelectedItemIndexes([]);
    setSuccessImportCount(null);
  };

  // Toggle de seleção de item
  const toggleItemSelection = (index: number) => {
    setSelectedItemIndexes((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const toggleSelectAll = () => {
    if (!parsedData) return;
    if (selectedItemIndexes.length === parsedData.itens.length) {
      setSelectedItemIndexes([]);
    } else {
      setSelectedItemIndexes(parsedData.itens.map((_, idx) => idx));
    }
  };

  // Converte item importado da NF em ProdutoOutput precificado pelo motor fiscal
  const convertItemToProdutoOutput = (item: NfeItemImportado): ProdutoOutput => {
    const baseProd = calcularProdutoFiscal({
      sku: item.codigo,
      descricao: item.descricao,
      ncm: item.ncmFormatado || item.ncm,
      quantidade_estoque: item.quantidade,
      preco_compra_bruto: item.valorUnitario,
      custo_liquido_unitario: item.custoLiquidoCalculado,
      modo: 'MARGEM_ALVO',
      margem_lucro_desejada_pct: targetMarginPct,
      aliquota_cbs_pct: item.sugestaoReforma.aliquota_cbs_pct,
      aliquota_ibs_pct: item.sugestaoReforma.aliquota_ibs_pct,
      aliquota_ipi_pct: item.sugestaoReforma.aliquota_ipi_pct,
    });

    // Anexa rastreabilidade de origem (NF-e, fornecedor, datas)
    if (parsedData) {
      baseProd.nfeOriginKey = parsedData.chaveAcesso;
      baseProd.nfeOriginNumber = parsedData.numeroNF;
      baseProd.lastNfeDate = parsedData.dataEmissao;
      baseProd.supplierName = parsedData.emitente.nomeFantasia || parsedData.emitente.razaoSocial;
      baseProd.supplierCnpj = parsedData.emitente.cnpjCpf;
      baseProd.tipoOrigemEstoque = 'NFE';
    }

    return baseProd;
  };

  // Importar itens selecionados para o estoque
  const handleImportToStock = () => {
    if (!parsedData) return;
    const itemsToImport = parsedData.itens.filter((_, idx) =>
      selectedItemIndexes.includes(idx)
    );

    if (itemsToImport.length === 0) return;

    // 1. Gera produtos com rastreabilidade
    const produtos = itemsToImport.map(convertItemToProdutoOutput);

    // 2. Gera movimentações de estoque para rastreabilidade permanente
    const nowIso = new Date().toISOString();
    const movements: StockMovement[] = itemsToImport.map((it) => ({
      id: `MOV-NFE-${parsedData.numeroNF}-${it.codigo}-${Date.now()}`,
      productId: it.codigo,
      productDescription: it.descricao,
      nfeId: parsedData.chaveAcesso,
      nfeAccessKey: parsedData.chaveAcesso,
      nfeNumber: parsedData.numeroNF,
      nfeSeries: parsedData.serie,
      itemNumber: it.itemNumero,
      quantity: it.quantidade,
      unitCost: it.custoLiquidoCalculado,
      totalCost: it.custoLiquidoCalculado * it.quantidade,
      movementDate: nowIso,
      movementType: 'ENTRADA_NFE',
      source: 'NFE',
      user: 'Operador de Compras',
      notes: `Entrada via NF-e ${parsedData.numeroNF} de ${parsedData.emitente.razaoSocial}`,
    }));
    storageService.saveStockMovementsBatch(movements);

    // 3. Atualiza NF-e armazenada com status de estoque vinculado
    const existingDoc = storageService.findNfeByAccessKey(parsedData.chaveAcesso);
    if (existingDoc) {
      const updatedDoc: NfeDocumentStored = {
        ...existingDoc,
        estoqueVinculado: true,
        dataVinculoEstoque: nowIso,
        status: 'ESTOQUE_VINCULADO',
        usuarioConfirmador: 'Operador de Compras',
        dataConfirmacao: nowIso,
        movimentacoesGeradasIds: movements.map((m) => m.id),
      };
      storageService.saveNfeDocument(updatedDoc);
    }

    // 4. Registra auditoria
    const audit: TaxAuditLog = {
      id: `LOG-ENTRADA-${Date.now()}`,
      dataHora: nowIso,
      usuario: 'Operador de Compras',
      regraId: parsedData.chaveAcesso,
      regraNome: `NF-e ${parsedData.numeroNF}`,
      acao: 'ENTRADA_ESTOQUE_NFE',
      motivo: `Entrada de ${produtos.length} item(ns) confirmada para o estoque físico. Custo total apurado: ${formatCurrencyBRL(
        produtos.reduce((acc, p) => acc + (p.custos?.custo_liquido_unitario ?? 0) * (p.quantidade_estoque || 0), 0)
      )}`,
      fonte: 'USUARIO',
      vigencia: nowIso.slice(0, 10),
    };
    storageService.saveAuditLog(audit);

    // 5. Atualiza estoque no estado pai
    onImportProductsToStock(produtos);
    refreshPendingNfes();
    setSuccessImportCount(produtos.length);
    setTimeout(() => setSuccessImportCount(null), 4000);
  };

  // Cancelar cadastro / Estornar entrada do estoque da NF-e atual
  const handleCancelStockRegistration = () => {
    if (!parsedData) return;
    const existingDoc = storageService.findNfeByAccessKey(parsedData.chaveAcesso);
    if (!existingDoc || !existingDoc.estoqueVinculado) {
      alert('Esta nota fiscal não possui entrada confirmada no estoque.');
      return;
    }

    const confirmRevert = window.confirm(
      `Tem certeza que deseja cancelar o cadastro e ESTORNAR a entrada da NF-e nº ${parsedData.numeroNF}?\n\nAs quantidades dos produtos serão debitadas do estoque físico e sincronizadas no PostgreSQL Neon.`
    );
    if (!confirmRevert) return;

    const allProducts = storageService.loadProducts();
    const nowIso = new Date().toISOString();
    const revertMovements: StockMovement[] = [];
    const modifiedProducts: ProdutoOutput[] = [];

    const updatedProducts = allProducts.map((p) => {
      // Verifica se o item pertence a esta NF-e
      const nfeItem = parsedData.itens.find((it) => it.codigo === p.sku || it.cEAN === p.sku);
      if (!nfeItem) return p;

      const currentQtd = p.quantidade_estoque || 0;
      const deductQtd = nfeItem.quantidade;
      const newQtd = Math.max(0, currentQtd - deductQtd);

      revertMovements.push({
        id: `ESTORNO-NFE-${parsedData.numeroNF}-${p.sku}-${Date.now()}`,
        productId: p.sku,
        productDescription: p.descricao,
        nfeId: parsedData.chaveAcesso,
        nfeAccessKey: parsedData.chaveAcesso,
        nfeNumber: parsedData.numeroNF,
        nfeSeries: parsedData.serie,
        itemNumber: nfeItem.itemNumero,
        quantity: deductQtd,
        unitCost: nfeItem.custoLiquidoCalculado,
        totalCost: nfeItem.custoLiquidoCalculado * deductQtd,
        movementDate: nowIso,
        movementType: 'AJUSTE_SAIDA',
        source: 'MANUAL',
        user: 'Operador de Compras',
        notes: `Estorno de entrada - Cancelamento de cadastro da NF-e nº ${parsedData.numeroNF} (${deductQtd} un estornadas)`,
      });

      const updatedP: ProdutoOutput = {
        ...p,
        quantidade_estoque: newQtd,
        tipoOrigemEstoque: newQtd === 0 ? 'AVULSO' : p.tipoOrigemEstoque,
      };
      modifiedProducts.push(updatedP);
      return updatedP;
    });

    // 1. Salva produtos no storage local e no PostgreSQL Neon
    storageService.saveProducts(updatedProducts);
    modifiedProducts.forEach((prod) => {
      storageService.saveProductToBackend(prod);
    });

    // 2. Salva movimentações de estorno
    if (revertMovements.length > 0) {
      storageService.saveStockMovementsBatch(revertMovements);
    }

    // 3. Atualiza NF-e armazenada para status de pendente / estornada
    const updatedDoc: NfeDocumentStored = {
      ...existingDoc,
      estoqueVinculado: false,
      status: 'CANCELADA_OU_ESTORNADA',
      usuarioConfirmador: undefined,
      dataConfirmacao: undefined,
      dataVinculoEstoque: undefined,
    };
    storageService.saveNfeDocument(updatedDoc);
    storageService.saveNfeDocumentToBackend(updatedDoc);

    // 4. Log de auditoria
    const audit: TaxAuditLog = {
      id: `LOG-ESTORNO-${Date.now()}`,
      dataHora: nowIso,
      usuario: 'Operador de Compras',
      regraId: parsedData.chaveAcesso,
      regraNome: `Estorno NF-e ${parsedData.numeroNF}`,
      acao: 'ESTORNO_ESTOQUE_NFE',
      motivo: `Cancelamento de cadastro e estorno físico de estoque da NF-e ${parsedData.numeroNF}. ${revertMovements.length} item(ns) debitados do estoque e sincronizados no PostgreSQL Neon.`,
      fonte: 'USUARIO',
      vigencia: nowIso.slice(0, 10),
    };
    storageService.saveAuditLog(audit);

    // Notifica atualizações de estado
    if (onStockUpdated) onStockUpdated();
    refreshPendingNfes();
    setDuplicateWarning(
      `Cadastro cancelado com sucesso! A entrada da NF-e nº ${parsedData.numeroNF} foi estornada do estoque e sincronizada no Neon.`
    );
    alert(`Entrada da NF-e nº ${parsedData.numeroNF} estornada com sucesso do estoque!`);
  };

  // Enviar item específico para o simulador
  const handleSendSingleItemToSimulator = (item: NfeItemImportado) => {
    const produto = convertItemToProdutoOutput(item);
    onSendToSimulator(produto);
  };

  return (
    <div className="space-y-6">
      {/* Header do Módulo */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <FileCode className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Leitor & Analisador de XML de Notas Fiscais (NF-e / NFC-e)
                </h2>
                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
                  SEFAZ 4.00
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">
                Envie o arquivo XML emitido pelo seu fornecedor. O motor analisa automaticamente a chave, emitente,
                produtos, custos de compra, tributos destacados (ICMS, PIS, COFINS, IPI) e calcula o custo líquido
                projetando a precificação com CBS e IBS da Reforma Tributária.
              </p>
            </div>
          </div>


          <div className="flex items-center gap-2">
            {parsedData && (
              <button
                type="button"
                onClick={handleClear}
                className="flex items-center space-x-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-semibold border border-slate-300 dark:border-slate-700 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Área de Upload / Drag & Drop */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-2xl border-2 border-dashed transition-all p-8 text-center ${
          isDragOver
            ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/60 hover:border-slate-400'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xml,text/xml"
          onChange={handleFileChange}
          className="hidden"
          id="xml-file-upload-input"
        />

        <div className="max-w-md mx-auto space-y-3">
          <div className="mx-auto h-12 w-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <UploadCloud className="h-6 w-6" />
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Arraste e solte o arquivo XML da NF-e aqui
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Aceita arquivos de Nota Fiscal Eletrônica (modelo 55) e Cupom Fiscal (modelo 65)
            </p>
          </div>

          <div className="flex items-center justify-center space-x-3 pt-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              Selecionar Arquivo do Computador
            </button>
          </div>

          {fileName && (
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              <FileCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>{fileName}</span>
            </div>
          )}
        </div>
      </div>

      {/* Alerta de Erro de Formato / Validação */}
      {errorMessage && (
        <div
          id="xml-error-banner"
          className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-900 dark:text-rose-200 space-y-2 animate-fadeIn"
        >
          <div className="flex items-start space-x-3">
            <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-sm font-bold">Arquivo XML fora do padrão necessário</h4>
              <p className="text-xs text-rose-700 dark:text-rose-300 mt-1 leading-relaxed">
                {errorMessage}
              </p>
              <div className="mt-3 p-3 bg-white/70 dark:bg-slate-900/80 rounded-xl border border-rose-200/80 dark:border-rose-900/40 text-[11px] text-slate-700 dark:text-slate-300">
                <span className="font-semibold block mb-1">Como resolver:</span>
                <ul className="list-disc list-inside space-y-0.5">
                  <li>Certifique-se de fazer o download do arquivo XML completo direto do portal da SEFAZ ou do ERP do emissor.</li>
                  <li>Não envie arquivos DANFE em PDF ou relatórios convertidos para texto. O arquivo precisa ser o XML assinado digitalmente.</li>
                  <li>O XML deve conter as tags padrão da SEFAZ como <code className="text-rose-600 dark:text-rose-400">&lt;infNFe&gt;</code> e os produtos em <code className="text-rose-600 dark:text-rose-400">&lt;det&gt;</code>.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Seção de Notas Fiscais Pendentes de Entrada (quando nenhuma nota estiver aberta) */}
      {!parsedData && pendingNfes.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-amber-900/60 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-amber-500" />
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Notas Fiscais Importadas Pendentes de Entrada ({pendingNfes.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Estas notas já foram importadas mas ainda não tiveram seus produtos lançados no estoque. Clique em "Consultar / Conferir" para reabri-las.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={refreshPendingNfes}
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-amber-600 transition-colors"
              title="Atualizar lista de pendentes"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {pendingNfes.map((doc) => (
              <div
                key={doc.accessKey}
                className="p-3 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-slate-100/60 dark:hover:bg-slate-800/80 transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-xs text-slate-900 dark:text-white">
                      NF-e Nº {doc.number} (Série {doc.series})
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                      Pendente de Entrada
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {doc.emitNomeFantasia || doc.emitRazaoSocial}
                    </span>{' '}
                    • CNPJ: {doc.emitCnpjCpf} • {doc.totalItens} item(ns)
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    Valor Total: {formatCurrencyBRL(doc.valorTotalNfe)} • Emissão:{' '}
                    {new Date(doc.issueDate).toLocaleDateString('pt-BR')}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => loadStoredNfe(doc)}
                  className="inline-flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors cursor-pointer self-start sm:self-center"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Consultar & Conferir Nota</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alerta de Duplicidade / Status da NF-e */}
      {duplicateWarning && (
        <div
          id="xml-duplicate-warning-banner"
          className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-start space-x-3 text-xs animate-fadeIn"
        >
          <ShieldCheck className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-bold block mb-0.5">Controle de Duplicidade & Integridade</span>
            <p className="leading-relaxed">{duplicateWarning}</p>
          </div>
        </div>
      )}

      {/* Mensagem de sucesso ao importar para estoque */}
      {successImportCount !== null && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 flex items-center space-x-2 text-xs font-semibold animate-fadeIn">
          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
          <span>
            Sucesso! {successImportCount} mercadoria(s) importada(s) da Nota Fiscal diretamente para o Estoque com formação de preço baseada na Reforma Tributária!
          </span>
        </div>
      )}

      {/* Dados Extraídos com Sucesso */}
      {parsedData && (
        <div className="space-y-6">
          {/* Cartões de Metadados da Nota Fiscal & Tributação Identificada */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Dados da NF */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Documento Fiscal
              </div>
              <div className="text-base font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span>NF-e Nº {parsedData.numeroNF}</span>
                <span className="text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-slate-600 dark:text-slate-300">
                  Série {parsedData.serie}
                </span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                Emissão: <span className="font-semibold text-slate-900 dark:text-white">{parsedData.dataEmissao}</span>
              </div>
              <div className="text-xs text-slate-500 truncate" title={parsedData.naturezaOperacao}>
                Nat: {parsedData.naturezaOperacao}
              </div>
              <div className="text-[10px] font-mono text-slate-400 break-all bg-slate-50 dark:bg-slate-800/60 p-1.5 rounded-lg">
                Chave: {parsedData.chaveAcesso || 'Não informada no cabeçalho'}
              </div>
            </div>

            {/* Emitente */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Emitente / Fornecedor
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate" title={parsedData.emitente.razaoSocial}>
                {parsedData.emitente.razaoSocial}
              </div>
              {parsedData.emitente.nomeFantasia && (
                <div className="text-xs text-slate-500 truncate">
                  Fantasia: {parsedData.emitente.nomeFantasia}
                </div>
              )}
              <div className="text-xs text-slate-600 dark:text-slate-400">
                CNPJ/CPF: <span className="font-mono font-semibold">{parsedData.emitente.cnpjCpf || 'N/D'}</span>
              </div>
              <div className="text-xs text-slate-500">
                Local: {parsedData.emitente.municipio ? `${parsedData.emitente.municipio} - ` : ''}{parsedData.emitente.uf}
              </div>
            </div>

            {/* Totais e Créditos Fiscais */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Totais da Nota & Créditos
              </div>
              <div className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                Total NF: {formatCurrencyBRL(parsedData.totais.valorNota)}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 flex justify-between">
                <span>Produtos:</span>
                <span className="font-semibold">{formatCurrencyBRL(parsedData.totais.valorProdutos)}</span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 flex justify-between">
                <span>Créditos Recuperáveis:</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatCurrencyBRL(parsedData.totais.totalCreditosRecuperaveis)}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                <span>ICMS: {formatCurrencyBRL(parsedData.totais.totalICMS)}</span>
                <span>PIS/COF: {formatCurrencyBRL(parsedData.totais.totalPIS + parsedData.totais.totalCOFINS)}</span>
                <span>IPI: {formatCurrencyBRL(parsedData.totais.totalIPI)}</span>
              </div>
            </div>

            {/* Reforma Tributária (CBS & IBS Identificados) */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-emerald-300/80 dark:border-emerald-800/80 shadow-xs space-y-2">
              <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center justify-between">
                <span>Reforma: CBS & IBS</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                  {parsedData.resumoTributacao?.origemDominante === 'XML_NATIVO'
                    ? 'Extraído do XML'
                    : 'Projeção Fixa NCM'}
                </span>
              </div>
              <div className="text-base font-bold text-slate-900 dark:text-white">
                Total CBS+IBS: {formatCurrencyBRL(
                  (parsedData.resumoTributacao?.totalCbsEstimado || 0) +
                  (parsedData.resumoTributacao?.totalIbsEstimado || 0)
                )}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 flex justify-between">
                <span>CBS (8,8% ref):</span>
                <span className="font-semibold font-mono text-emerald-600 dark:text-emerald-400">
                  {formatCurrencyBRL(parsedData.resumoTributacao?.totalCbsEstimado || 0)}
                </span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 flex justify-between">
                <span>IBS (17,7% ref):</span>
                <span className="font-semibold font-mono text-teal-600 dark:text-teal-400">
                  {formatCurrencyBRL(parsedData.resumoTributacao?.totalIbsEstimado || 0)}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                <span>Isentos Cesta: {parsedData.resumoTributacao?.itensIsentosCesta || 0}</span>
                <span>Reduzidos: {parsedData.resumoTributacao?.itensReduzidos || 0}</span>
                <span>Padrão: {parsedData.resumoTributacao?.itensPadrao || 0}</span>
              </div>
            </div>
          </div>

          {/* Barra de Ações para Importação dos Itens */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={toggleSelectAll}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                {selectedItemIndexes.length === parsedData.itens.length
                  ? 'Desmarcar Todos'
                  : 'Selecionar Todos'}
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {selectedItemIndexes.length} de {parsedData.itens.length} produto(s) selecionado(s)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center space-x-2">
                <label className="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                  Margem Alvo Padrão:
                </label>
                <div className="relative w-24">
                  <input
                    type="number"
                    min="0"
                    max="90"
                    step="1"
                    value={targetMarginPct}
                    onChange={(e) => setTargetMarginPct(Number(e.target.value))}
                    className="w-full px-2 py-1 pr-6 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold text-slate-900 dark:text-white text-right focus:outline-hidden"
                  />
                  <span className="absolute right-2 top-1 text-xs text-slate-400">%</span>
                </div>
              </div>

              {/* Botão de Visualizar / Imprimir DANFE */}
              <button
                type="button"
                onClick={() => setShowDanfeModal(true)}
                className="flex items-center space-x-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-300 dark:border-slate-700 transition-colors cursor-pointer"
                title="Visualizar e Imprimir DANFE oficial desta Nota Fiscal"
              >
                <Printer className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Ver DANFE / PDF</span>
              </button>

              {/* Botão de Cancelar Cadastro / Estorno se já estiver lançado no estoque */}
              {storageService.findNfeByAccessKey(parsedData.chaveAcesso)?.estoqueVinculado ? (
                <button
                  id="btn-cancel-stock-entry"
                  type="button"
                  onClick={handleCancelStockRegistration}
                  className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                  title="Cancelar cadastro desta nota fiscal e debitar as quantidades do estoque"
                >
                  <Undo2 className="h-4 w-4" />
                  <span>Cancelar Cadastro (Estornar do Estoque)</span>
                </button>
              ) : (
                <button
                  id="btn-import-stock-selected"
                  type="button"
                  onClick={handleImportToStock}
                  disabled={selectedItemIndexes.length === 0}
                  className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <PackagePlus className="h-4 w-4" />
                  <span>Importar {selectedItemIndexes.length} Item(ns) p/ Estoque</span>
                </button>
              )}
            </div>
          </div>

          {/* Tabela Técnica Detalhada dos Itens da NF-e */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Layers className="h-4 w-4 text-emerald-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Produtos & Análise Fiscal da Nota ({parsedData.itens.length})
                </h3>
              </div>
              <span className="text-xs text-slate-400">
                NCM com e sem ponto reconhecidos automaticamente
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-semibold">
                    <th className="py-3 px-3 w-10 text-center">Sel</th>
                    <th className="py-3 px-3">Código / SKU</th>
                    <th className="py-3 px-3">Descrição da Mercadoria</th>
                    <th className="py-3 px-3">NCM (Sem/Com Ponto)</th>
                    <th className="py-3 px-3 text-right">Qtd</th>
                    <th className="py-3 px-3 text-right">Preço Compra Bruto</th>
                    <th className="py-3 px-3 text-right">Créditos Tributários</th>
                    <th className="py-3 px-3 text-right">Custo Líquido Unit.</th>
                    <th className="py-3 px-3 text-center">Reforma (CBS+IBS+IPI)</th>
                    <th className="py-3 px-3 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {parsedData.itens.map((item, idx) => {
                    const isSelected = selectedItemIndexes.includes(idx);
                    const totalAliqReforma = round2(
                      item.sugestaoReforma.aliquota_cbs_pct +
                        item.sugestaoReforma.aliquota_ibs_pct +
                        item.sugestaoReforma.aliquota_ipi_pct
                    );

                    return (
                      <tr
                        key={idx}
                        className={`transition-colors ${
                          isSelected
                            ? 'bg-emerald-50/30 dark:bg-emerald-950/20 hover:bg-emerald-50/50'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-3 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleItemSelection(idx)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                          {item.codigo}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-slate-900 dark:text-white">
                            {item.descricao}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Un: {item.unidade} • CFOP: {item.cfop}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {item.ncmFormatado}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            Sem ponto: {item.ncm}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate max-w-[140px]" title={item.sugestaoReforma.categoria}>
                            {item.sugestaoReforma.categoria}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-slate-800 dark:text-slate-200">
                          {item.quantidade}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-900 dark:text-white">
                          {formatCurrencyBRL(item.valorUnitario)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-600 dark:text-slate-400">
                          {formatCurrencyBRL(item.tributosNota.totalTributosRecuperaveis)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {formatCurrencyBRL(item.custoLiquidoCalculado)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center space-x-1">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                item.sugestaoReforma.regime === 'ISENTO_CESTA'
                                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                  : item.sugestaoReforma.regime === 'REDUZIDO_60'
                                  ? 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300'
                                  : item.sugestaoReforma.regime === 'SELETIVO'
                                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {totalAliqReforma.toFixed(1)}%
                            </span>
                            {item.tributacaoIdentificada?.origem === 'XML_NATIVO' ? (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-600 text-white" title="Alíquotas e tributos identificados diretamente nas tags XML da NF-e">
                                XML
                              </span>
                            ) : (
                              <span className="text-[9px] font-medium px-1 py-0.2 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300" title="Alíquotas fixas padrão aplicadas automaticamente com base na NCM">
                                NCM
                              </span>
                            )}
                            {item.taxResult && (
                              <span
                                className="text-[9px] font-bold px-1 py-0.2 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300"
                                title={`Motor Fiscal: ${item.taxResult.ruleName} (Prioridade P${item.taxResult.priorityApplied})`}
                              >
                                P{item.taxResult.priorityApplied}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            CBS {item.sugestaoReforma.aliquota_cbs_pct}% + IBS {item.sugestaoReforma.aliquota_ibs_pct}%
                          </div>
                          {item.tributacaoIdentificada && (
                            <div className="text-[9px] font-mono text-emerald-600 dark:text-emerald-400">
                              ≈ {formatCurrencyBRL(
                                (item.tributacaoIdentificada.valorCbsItem || 0) +
                                (item.tributacaoIdentificada.valorIbsItem || 0)
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleSendSingleItemToSimulator(item)}
                            title="Simular precificação detalhada deste item"
                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors"
                          >
                            <Calculator className="h-3 w-3" />
                            <span>Simular</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {/* MODAL: Visualizador / Impressão de DANFE da NF-e aberta */}
      {showDanfeModal && parsedData && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header com botões */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
              <div className="flex items-center space-x-2">
                <Printer className="h-5 w-5 text-emerald-500" />
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  DANFE - Documento Auxiliar da Nota Fiscal Eletrônica (NF-e nº {parsedData.numeroNF})
                </h3>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                  title="Imprimir ou Salvar como PDF no navegador"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Imprimir / Salvar PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowDanfeModal(false)}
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
                  <span>RECEBEMOS DE {parsedData.emitente.razaoSocial} OS PRODUTOS CONSTANTES DA NOTA FISCAL INDICADA AO LADO</span>
                  <span className="font-bold text-[10px]">NF-e Nº {parsedData.numeroNF} • SÉRIE {parsedData.serie}</span>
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
                      {parsedData.emitente.razaoSocial}
                    </div>
                    {parsedData.emitente.nomeFantasia && (
                      <div className="text-[10px] font-bold text-slate-700">
                        {parsedData.emitente.nomeFantasia}
                      </div>
                    )}
                    <div className="text-[10px] text-slate-700 mt-1 leading-tight">
                      {parsedData.emitente.endereco || 'Endereço Comercial'}
                    </div>
                    <div className="text-[10px] text-slate-700">
                      {parsedData.emitente.municipio} - {parsedData.emitente.uf}
                    </div>
                  </div>
                  <div className="text-[9px] text-slate-700 font-mono mt-2 pt-2 border-t border-slate-300">
                    CNPJ: <span className="font-bold">{parsedData.emitente.cnpjCpf}</span> • IE: <span className="font-bold">{parsedData.emitente.ie}</span>
                  </div>
                </div>

                {/* Bloco Central DANFE */}
                <div className="col-span-3 p-3 border-r-2 border-slate-900 text-center flex flex-col justify-center items-center bg-slate-50/50">
                  <div className="text-xl font-black tracking-widest leading-none">DANFE</div>
                  <div className="text-[8px] font-semibold text-slate-600 mt-0.5 leading-tight">
                    Documento Auxiliar da Nota Fiscal Eletrônica
                  </div>
                  <div className="mt-2 text-[10px] space-y-0.5 font-bold">
                    <div>0 - ENTRADA / 1 - SAÍDA: <span className="px-1.5 py-0.2 border border-slate-900 font-mono">{parsedData.tipoOperacao === '0' ? '0' : '1'}</span></div>
                    <div>Nº {parsedData.numeroNF}</div>
                    <div>SÉRIE {parsedData.serie}</div>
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
                      {parsedData.chaveAcesso.replace(/(\d{4})/g, '$1 ').trim()}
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
                  <span className="font-bold">{parsedData.naturezaOperacao || 'COMPRA PARA INDUSTRIALIZAÇÃO / COMERCIALIZAÇÃO'}</span>
                </div>
                <div className="col-span-4 p-1.5">
                  <span className="text-[8px] uppercase font-bold text-slate-500 block">PROTOCOLO DE AUTORIZAÇÃO DE USO</span>
                  <span className="font-mono font-semibold">{parsedData.protocolo || '135240008923481 - Autorizada'}</span>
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
                    <span className="font-bold">{parsedData.destinatario.razaoSocial}</span>
                  </div>
                  <div className="col-span-4">
                    <span className="text-[8px] text-slate-500 block">CNPJ / CPF</span>
                    <span className="font-mono font-bold">{parsedData.destinatario.cnpjCpf}</span>
                  </div>
                  <div className="col-span-6">
                    <span className="text-[8px] text-slate-500 block">ENDEREÇO</span>
                    <span>{parsedData.destinatario.endereco || 'Consumidor / Endereço Fiscal'}</span>
                  </div>
                  <div className="col-span-3">
                    <span className="text-[8px] text-slate-500 block">MUNICÍPIO / UF</span>
                    <span>{parsedData.destinatario.municipio || 'Goiânia'} / {parsedData.destinatario.uf || 'GO'}</span>
                  </div>
                  <div className="col-span-3">
                    <span className="text-[8px] text-slate-500 block">INSCRIÇÃO ESTADUAL</span>
                    <span className="font-mono">{parsedData.destinatario.ie || 'ISENTO'}</span>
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
                    <span className="font-mono font-bold">{formatCurrencyBRL(parsedData.totais.valorProdutos || 0)}</span>
                  </div>
                  <div>
                    <span className="text-[8px] text-slate-500 block text-left">VALOR ICMS</span>
                    <span className="font-mono font-bold">{formatCurrencyBRL(parsedData.totais.totalICMS || 0)}</span>
                  </div>
                  <div>
                    <span className="text-[8px] text-slate-500 block text-left">VALOR DO IPI</span>
                    <span className="font-mono font-bold">{formatCurrencyBRL(parsedData.totais.totalIPI || 0)}</span>
                  </div>
                  <div>
                    <span className="text-[8px] text-slate-500 block text-left">VALOR PIS</span>
                    <span className="font-mono font-bold">{formatCurrencyBRL(parsedData.totais.totalPIS || 0)}</span>
                  </div>
                  <div>
                    <span className="text-[8px] text-slate-500 block text-left">VALOR COFINS</span>
                    <span className="font-mono font-bold">{formatCurrencyBRL(parsedData.totais.totalCOFINS || 0)}</span>
                  </div>
                  <div className="bg-slate-100 p-1 rounded">
                    <span className="text-[8px] text-slate-700 block text-left font-bold">TOTAL DA NOTA</span>
                    <span className="font-mono font-black text-xs text-slate-900">{formatCurrencyBRL(parsedData.totais.valorNota)}</span>
                  </div>
                </div>
              </div>

              {/* Tabela de Produtos / Serviços */}
              <div className="border border-slate-900 overflow-hidden text-[9px]">
                <div className="bg-slate-100 p-1 text-[8px] font-bold uppercase border-b border-slate-900">
                  DADOS DOS PRODUTOS / SERVIÇOS ({parsedData.itens.length} ITENS)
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
                    {parsedData.itens.map((it) => (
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
                  {parsedData.informacoesAdicionais?.infCpl ||
                    'Documento emitido por ME ou EPP optante pelo Simples Nacional. Permite o aproveitamento de crédito nos termos do artigo 23 da Lei Complementar nº 123/2006. Sistema KIPSON ERP 1.0.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
