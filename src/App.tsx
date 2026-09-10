/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  ProdutoOutput,
  OrcamentoDetalhado,
  NfeDocumentStored,
} from './types';
import { INITIAL_PRODUCTS } from './data/initialStock';
import {
  calcularOrcamento,
  round2,
} from './utils/calculator';
import { Header, ActiveTabType } from './components/Header';
import { PricingSimulator } from './components/PricingSimulator';
import { StockManager } from './components/StockManager';
import { OrderQuoteBuilder } from './components/OrderQuoteBuilder';
import { getTemporalTaxReference } from './utils/taxTemporalEngine';
import { TaxReformGuide } from './components/TaxReformGuide';
import { TaxTimelineView } from './components/TaxTimelineView';
import { NfeXmlImporter } from './components/NfeXmlImporter';
import { FiscalRulesManager } from './components/FiscalRulesManager';
import { SalesManager } from './components/SalesManager';
import { NfeManager } from './components/NfeManager';
import { ProductGroupsManager } from './components/ProductGroupsManager';
import { CertificateConfigModal } from './components/CertificateConfigModal';
import { DashboardView } from './components/DashboardView';
import { CustomersManager } from './components/CustomersManager';
import { SuppliersManager } from './components/SuppliersManager';
import { BrandsManager } from './components/BrandsManager';
import { GlobalSearch } from './components/GlobalSearch';
import { ReportsManager } from './components/ReportsManager';
import { UsersManager } from './components/UsersManager';
import { ErrorBoundary } from './components/ErrorBoundary';
import { storageService } from './services/storageService';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthScreen } from './components/AuthScreen';
import { EmailVerificationNotice } from './components/EmailVerificationNotice';
import { Building2 } from 'lucide-react';

function ERPDashboard() {
  const [activeTab, setActiveTab] = useState<ActiveTabType>('sales');
  const [reportsInitialTab, setReportsInitialTab] = useState<'IDLE_STOCK' | 'SALES' | 'INVENTORY' | 'MOVEMENTS'>('IDLE_STOCK');
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);

  // Catálogo de produtos em estoque com persistência via Storage Service desacoplado
  const [products, setProducts] = useState<ProdutoOutput[]>(() => {
    return storageService.loadProducts();
  });

  // Ao montar ou autenticar sessão, sincroniza os produtos do PostgreSQL Neon associados ao UID do usuário
  useEffect(() => {
    let isMounted = true;
    storageService.loadProductsAsync().then((remoteProducts) => {
      if (isMounted && remoteProducts && remoteProducts.length > 0) {
        setProducts(remoteProducts);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const reloadProducts = () => {
    storageService.loadProductsAsync().then((remote) => {
      setProducts(remote);
    });
  };

  // Produto em edição no simulador
  const [simulatorProduct, setSimulatorProduct] = useState<ProdutoOutput | null>(null);

  // NF-e selecionada para conferência/abertura no importador
  const [nfeToImport, setNfeToImport] = useState<NfeDocumentStored | null>(null);

  // Orçamento ativo com persistência
  const [currentQuote, setCurrentQuote] = useState<OrcamentoDetalhado>(() => {
    const savedQuote = storageService.loadActiveQuote();
    if (savedQuote && savedQuote.itens && savedQuote.itens.length > 0) {
      return savedQuote;
    }

    // Inicializa com orçamento vazio e limpo
    return {
      id: `ORC-${Date.now()}`,
      numero_orcamento: 'ORC-0001',
      cliente: '',
      data_emissao: new Date().toISOString(),
      validadeDias: 10,
      dataValidade: new Date(Date.now() + 10 * 86400000).toISOString(),
      status: 'RASCUNHO',
      itens: [],
      quadro_tributario_consolidado: {
        total_cbs_reais: 0,
        total_ibs_reais: 0,
        total_ipi_reais: 0,
        total_tributos_reais: 0,
        carga_tributaria_efetiva_pct: 0,
      },
      subtotalGeral: 0,
      descontoTotal: 0,
      acrescimoTotal: 0,
      freteTotal: 0,
      valor_total_geral: 0,
      custo_total_orcamento: 0,
      lucro_total_orcamento: 0,
      margem_lucro_efetiva_pct: 0,
    };
  });

  // Salva no storage toda vez que o orçamento mudar
  const handleUpdateQuote = (newQuote: OrcamentoDetalhado) => {
    setCurrentQuote(newQuote);
    storageService.saveActiveQuote(newQuote);
  };

  // Salvar alterações de estoque no Storage Service e no Neon
  const persistProducts = (newProducts: ProdutoOutput[]) => {
    setProducts(newProducts);
    storageService.saveProducts(newProducts);
  };

  // Handler: Salvar ou atualizar produto no estoque a partir do simulador
  const handleSaveToStock = (produto: ProdutoOutput) => {
    const existingIndex = products.findIndex((p) => p.sku === produto.sku);
    let updated: ProdutoOutput[];
    if (existingIndex >= 0) {
      updated = [...products];
      updated[existingIndex] = produto;
    } else {
      updated = [produto, ...products];
    }
    persistProducts(updated);
    // Persiste imediatamente no PostgreSQL Neon associado ao UID autenticado
    storageService.saveProductToBackend(produto);
  };

  // Handler: Editar produto no simulador
  const handleEditProduct = (produto: ProdutoOutput) => {
    setSimulatorProduct(produto);
    setActiveTab('simulator');
  };

  // Handler: Deletar produto
  const handleDeleteProduct = (sku: string) => {
    const filtered = products.filter((p) => p.sku !== sku);
    persistProducts(filtered);
    // Exclui do PostgreSQL Neon associado ao UID autenticado
    storageService.deleteProductFromBackend(sku);
  };

  // Handler: Ajustar quantidade física em estoque
  const handleUpdateStockQuantity = (sku: string, newQtd: number) => {
    let updatedProduct: ProdutoOutput | null = null;
    const updated = products.map((p) => {
      if (p.sku !== sku) return p;
      const qtd = Math.max(0, newQtd);
      const custoBrutoTotal = round2(qtd * (p.custos?.preco_compra_bruto ?? 0));
      const custoLiquidoTotal = round2(qtd * (p.custos?.custo_liquido_unitario ?? 0));
      const faturamentoTotal = round2(qtd * (p.precificacao?.preco_venda_final ?? 0));
      const lucroTotal = round2(qtd * (p.precificacao?.lucro_unitario_reais ?? 0));

      const pUpdated = {
        ...p,
        quantidade_estoque: qtd,
        visao_estoque_consolidada: {
          valor_total_custo_bruto: custoBrutoTotal,
          valor_total_custo_liquido: custoLiquidoTotal,
          faturamento_estimado_total: faturamentoTotal,
          lucro_total_estimado: lucroTotal,
        },
      };
      updatedProduct = pUpdated;
      return pUpdated;
    });
    persistProducts(updated);
    if (updatedProduct) {
      storageService.saveProductToBackend(updatedProduct);
    }
  };

  // Handler: Adicionar item ao orçamento
  const handleAddToQuote = (produto: ProdutoOutput, quantity: number = 1) => {
    const existingItemIdx = currentQuote.itens.findIndex(
      (it) => it.sku === produto.sku
    );

    let novosItens: any[];
    if (existingItemIdx >= 0) {
      novosItens = currentQuote.itens.map((it, idx) => ({
        sku: it.sku,
        descricao: it.descricao,
        ncm: it.ncm,
        quantidade: idx === existingItemIdx ? it.quantidade + quantity : it.quantidade,
        preco_unitario: it.preco_unitario,
        custo_unitario: it.custo_unitario,
        aliquota_cbs_pct: it.aliquota_cbs_pct,
        aliquota_ibs_pct: it.aliquota_ibs_pct,
        aliquota_ipi_pct: it.aliquota_ipi_pct,
      }));
    } else {
      novosItens = [
        ...currentQuote.itens.map((it) => ({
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
          sku: produto.sku,
          descricao: produto.descricao,
          ncm: produto.ncm,
          quantidade: quantity,
          preco_unitario: produto.precificacao.preco_venda_final,
          custo_unitario: produto.custos.custo_liquido_unitario,
          aliquota_cbs_pct: produto.tributos_unitarios.aliquota_cbs_pct,
          aliquota_ibs_pct: produto.tributos_unitarios.aliquota_ibs_pct,
          aliquota_ipi_pct: produto.tributos_unitarios.aliquota_ipi_pct,
        },
      ];
    }

    const recalculo = calcularOrcamento(
      novosItens,
      currentQuote.numero_orcamento,
      currentQuote.cliente
    );
    setCurrentQuote(recalculo);
  };

  // Handler: Criar novo produto do zero no simulador
  const handleAddNewProductClick = () => {
    const defaultNcm = '8471.30.12';
    const tempRef = getTemporalTaxReference(new Date(), defaultNcm);
    const aliqCbs = tempRef.cbs.aliquota;
    const aliqIbs = tempRef.ibs.aliquotaTotal;
    const precoCusto = 100.0;
    const margem = 0.20;
    const somaTrib = (aliqCbs + aliqIbs) / 100;
    const divisor = Math.max(0.01, 1 - margem - somaTrib);
    const precoVenda = Math.round((precoCusto / divisor) * 100) / 100;
    const vCbs = Math.round(precoVenda * (aliqCbs / 100) * 100) / 100;
    const vIbs = Math.round(precoVenda * (aliqIbs / 100) * 100) / 100;
    const totalImpostos = Math.round((vCbs + vIbs) * 100) / 100;
    const lucro = Math.round((precoVenda - precoCusto - totalImpostos) * 100) / 100;

    setSimulatorProduct({
      sku: `PROD-${Math.floor(100 + Math.random() * 900)}`,
      descricao: '',
      ncm: defaultNcm,
      quantidade_estoque: 10,
      custos: {
        preco_compra_bruto: precoCusto,
        custo_liquido_unitario: precoCusto,
      },
      tributos_unitarios: {
        aliquota_cbs_pct: aliqCbs,
        valor_cbs_reais: vCbs,
        aliquota_ibs_pct: aliqIbs,
        valor_ibs_reais: vIbs,
        aliquota_ipi_pct: 0.0,
        valor_ipi_reais: 0.0,
        total_impostos_reais: totalImpostos,
      },
      precificacao: {
        modo_utilizado: 'MARGEM_ALVO',
        preco_venda_final: precoVenda,
        lucro_unitario_reais: lucro,
        margem_lucro_real_pct: 20.0,
      },
      visao_estoque_consolidada: {
        valor_total_custo_bruto: precoCusto * 10,
        valor_total_custo_liquido: precoCusto * 10,
        faturamento_estimado_total: precoVenda * 10,
        lucro_total_estimado: lucro * 10,
      },
    });
    setActiveTab('simulator');
  };

  // Handler: Importar múltiplos produtos da Nota Fiscal XML para o Estoque
  const handleImportProductsFromXml = (novosProdutos: ProdutoOutput[]) => {
    let updated = [...products];

    novosProdutos.forEach((novo) => {
      const idx = updated.findIndex((p) => p.sku === novo.sku);
      if (idx >= 0) {
        // Se já existe, atualiza e soma a quantidade
        const existing = updated[idx];
        const combinedQtd = existing.quantidade_estoque + novo.quantidade_estoque;
        updated[idx] = {
          ...novo,
          quantidade_estoque: combinedQtd,
          visao_estoque_consolidada: {
            valor_total_custo_bruto: round2(combinedQtd * (novo.custos?.preco_compra_bruto ?? 0)),
            valor_total_custo_liquido: round2(combinedQtd * (novo.custos?.custo_liquido_unitario ?? 0)),
            faturamento_estimado_total: round2(combinedQtd * (novo.precificacao?.preco_venda_final ?? 0)),
            lucro_total_estimado: round2(combinedQtd * (novo.precificacao?.lucro_unitario_reais ?? 0)),
          },
        };
      } else {
        updated = [novo, ...updated];
      }
    });

    persistProducts(updated);
    novosProdutos.forEach((novo) => {
      const p = updated.find((item) => item.sku === novo.sku);
      if (p) {
        storageService.saveProductToBackend(p);
      }
    });
  };

  // Handler: Enviar item da NF-e direto para o Simulador
  const handleSendFromXmlToSimulator = (produto: ProdutoOutput) => {
    setSimulatorProduct(produto);
    setActiveTab('simulator');
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased flex flex-col font-sans">
      {/* Cabeçalho de Navegação e Status */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        stockCount={products.length}
        quoteItemCount={currentQuote.itens.length}
        onOpenCertModal={() => setIsCertModalOpen(true)}
        onNavigateToSalesReport={() => {
          setReportsInitialTab('SALES');
          setActiveTab('reports');
        }}
      />

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <ErrorBoundary>
          {activeTab === 'dashboard' && (
            <DashboardView
              products={products}
              onNavigate={(tab) => setActiveTab(tab as ActiveTabType)}
            />
          )}

          {activeTab === 'sales' && (
            <SalesManager
              products={products}
              onStockUpdated={reloadProducts}
              onNavigateToStock={() => setActiveTab('stock')}
            />
          )}

          {activeTab === 'quote' && (
            <OrderQuoteBuilder
              products={products}
              quote={currentQuote}
              onUpdateQuote={handleUpdateQuote}
              onStockUpdated={reloadProducts}
              onNavigateToSales={() => setActiveTab('sales')}
            />
          )}

          {activeTab === 'customers' && <CustomersManager />}

          {activeTab === 'suppliers' && <SuppliersManager />}

          {activeTab === 'brands' && <BrandsManager />}

          {activeTab === 'search' && (
            <GlobalSearch
              products={products}
              onSelectProduct={handleEditProduct}
              onNavigateToTab={(tab) => setActiveTab(tab as ActiveTabType)}
            />
          )}

          {activeTab === 'stock' && (
            <StockManager
              products={products}
              onEditProduct={handleEditProduct}
              onDeleteProduct={handleDeleteProduct}
              onUpdateStockQuantity={handleUpdateStockQuantity}
              onAddToQuote={handleAddToQuote}
              onAddNewClick={handleAddNewProductClick}
            />
          )}

          {activeTab === 'movements' && (
            <ReportsManager products={products} initialTab="MOVEMENTS" />
          )}

          {activeTab === 'nfe_manager' && (
            <NfeManager
              products={products}
              onNavigateToStock={(searchSkuOrNfe) => {
                setActiveTab('stock');
              }}
              onNavigateToImport={(nfe) => {
                setNfeToImport(nfe || null);
                setActiveTab('xml_nfe');
              }}
              onStockUpdated={reloadProducts}
            />
          )}

          {activeTab === 'xml_nfe' && (
            <NfeXmlImporter
              initialNfe={nfeToImport}
              onClearInitialNfe={() => setNfeToImport(null)}
              onImportProductsToStock={handleImportProductsFromXml}
              onSendToSimulator={handleSendFromXmlToSimulator}
              onNavigateToNfeManager={() => setActiveTab('nfe_manager')}
              onStockUpdated={reloadProducts}
            />
          )}

          {activeTab === 'groups' && (
            <ProductGroupsManager products={products} />
          )}

          {activeTab === 'simulator' && (
            <PricingSimulator
              key={simulatorProduct?.sku || 'new-product'}
              initialProduct={simulatorProduct}
              onSaveToStock={handleSaveToStock}
              onAddToQuote={handleAddToQuote}
            />
          )}

          {activeTab === 'fiscal_rules' && <FiscalRulesManager />}

          {activeTab === 'tax_timeline' && <TaxTimelineView />}

          {activeTab === 'tax_guide' && <TaxReformGuide />}

          {activeTab === 'reports' && (
            <ReportsManager
              products={products}
              initialTab={reportsInitialTab}
            />
          )}

          {activeTab === 'company_settings' && <FiscalRulesManager />}

          {activeTab === 'users' && <UsersManager />}
        </ErrorBoundary>
      </main>

      {/* Modal de Configuração de Certificado Digital A1 */}
      <CertificateConfigModal
        isOpen={isCertModalOpen}
        onClose={() => setIsCertModalOpen(false)}
      />

      {/* Rodapé institucional */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            Motor Fiscal de Regras de Negócio, Estoque & Orçamentos • IVA Dual (CBS 8,8% + IBS 17,7%) + IPI/IS
          </div>
          <div className="text-[11px] text-slate-400">
            Conformidade total com a Reforma Tributária Nacional (EC 132/23) • Armazenamento Seguro Local
          </div>
        </div>
      </footer>
    </div>
  );
}

function ERPAppContent() {
  const { currentUser, loading, isEmailVerified } = useAuth();

  // Estado de carregamento do Firebase Auth
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-10 h-10 border-3 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-4" />
        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
          <Building2 className="w-4 h-4 text-emerald-400" />
          <span>Autenticando sessão do ERP...</span>
        </div>
      </div>
    );
  }

  // Se o usuário não estiver autenticado, exibe a tela de login (Email/Senha ou Google)
  if (!currentUser) {
    return <AuthScreen />;
  }

  // Se o usuário estiver autenticado, mas o e-mail não estiver verificado, bloqueia o acesso
  // e exige a validação conforme o requisito do Firebase
  if (!isEmailVerified) {
    return <EmailVerificationNotice />;
  }

  // Usuário autenticado e com e-mail verificado: acesso completo liberado
  return <ERPDashboard />;
}

export default function App() {
  return (
    <AuthProvider>
      <ERPAppContent />
    </AuthProvider>
  );
}
