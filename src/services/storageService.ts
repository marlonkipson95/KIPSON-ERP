/**
 * Serviço de Persistência Desacoplado (Storage Service)
 *
 * Implementa o padrão Adapter para gerenciar armazenamento de dados do sistema.
 * Atualmente utiliza `localStorage` como backend primário, mas foi estruturado com
 * uma interface modular (FiscalStorageAdapter) que permite migrar futuramente para
 * bancos em nuvem (Firestore, Cloud SQL, PostgreSQL, Supabase ou API REST) sem
 * alterar a lógica dos componentes visuais.
 */

import {
  ProdutoOutput,
  OrcamentoDetalhado,
  FiscalCompany,
  TaxRule,
  NcmEntry,
  CfopEntry,
  CestEntry,
  CstCsosnEntry,
  CClassTribEntry,
  UfTaxRateEntry,
  TaxAuditLog,
  NfeDocumentStored,
  StockMovement,
  ProductGroup,
  Sale,
  FiscalDocument,
  CertificateConfig,
  Customer,
  Supplier,
  Brand,
  QuotationPrintConfig,
  AppUser,
} from '../types';
import { INITIAL_PRODUCTS } from '../data/initialStock';
import {
  INITIAL_COMPANY_CONFIG,
  INITIAL_TAX_RULES,
  INITIAL_NCMS,
  INITIAL_CFOPS,
  INITIAL_CESTS,
  INITIAL_CST_CSOSN,
  INITIAL_CCLASSTRIB,
  INITIAL_UF_RATES,
  INITIAL_AUDIT_LOGS,
} from '../data/fiscalInitialData';
import { INITIAL_PRODUCT_GROUPS } from '../data/initialGroups';
import {
  INITIAL_NFE_DOCUMENTS,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_SALES,
  INITIAL_CERTIFICATE_CONFIG,
} from '../data/initialNfeAndStockData';
import {
  INITIAL_CUSTOMERS,
  INITIAL_SUPPLIERS,
  INITIAL_BRANDS,
  INITIAL_USERS,
  DEFAULT_PRINT_CONFIG,
  INITIAL_QUOTES_LIST,
} from '../data/initialCrmAndErpData';
import {
  IbptMetadata,
  IbptTaxEntry,
  INITIAL_IBPT_METADATA,
  DEFAULT_IBPT_ENTRIES,
} from '../utils/ibptEngine';
import { fetchWithAuth } from './apiClient';

export interface FiscalStorageAdapter {
  // Gestão de Produtos do Estoque
  loadProducts(): ProdutoOutput[];
  saveProducts(products: ProdutoOutput[]): void;
  loadProductsAsync(): Promise<ProdutoOutput[]>;
  saveProductToBackend(product: ProdutoOutput): Promise<boolean>;
  deleteProductFromBackend(sku: string): Promise<boolean>;

  // Gestão de Orçamento Ativo
  loadActiveQuote(): OrcamentoDetalhado | null;
  saveActiveQuote(quote: OrcamentoDetalhado): void;

  // Histórico de Orçamentos Salvos
  loadQuotesHistory(): OrcamentoDetalhado[];
  saveQuoteToHistory(quote: OrcamentoDetalhado): void;
  deleteQuoteFromHistory(numeroOrcamento: string): void;

  // Gestão Fiscal Centralizada
  loadCompanyConfig(): FiscalCompany;
  saveCompanyConfig(company: FiscalCompany): void;

  loadTaxRules(): TaxRule[];
  saveTaxRules(rules: TaxRule[]): void;

  loadNcms(): NcmEntry[];
  saveNcms(ncms: NcmEntry[]): void;

  loadCfops(): CfopEntry[];
  saveCfops(cfops: CfopEntry[]): void;

  loadCests(): CestEntry[];
  saveCests(cests: CestEntry[]): void;

  loadCstCsosn(): CstCsosnEntry[];
  saveCstCsosn(items: CstCsosnEntry[]): void;

  loadCClassTrib(): CClassTribEntry[];
  saveCClassTrib(items: CClassTribEntry[]): void;

  loadUfRates(): UfTaxRateEntry[];
  saveUfRates(items: UfTaxRateEntry[]): void;

  loadAuditLogs(): TaxAuditLog[];
  saveAuditLog(log: TaxAuditLog): void;

  // Rastreabilidade e Movimentações de Estoque
  loadStockMovements(): StockMovement[];
  loadStockMovementsByProduct(productIdOrSku: string): StockMovement[];
  saveStockMovement(movement: StockMovement): void;
  saveStockMovementsBatch(movements: StockMovement[]): void;
  deleteStockMovementsByNfe(accessKey: string): void;

  // Documentos NF-e
  loadNfeDocuments(): NfeDocumentStored[];
  saveNfeDocument(doc: NfeDocumentStored): void;
  deleteNfeDocument(accessKey: string): void;
  findNfeByAccessKey(accessKey: string): NfeDocumentStored | undefined;
  loadNfeDocumentsAsync(): Promise<NfeDocumentStored[]>;
  saveNfeDocumentToBackend(doc: NfeDocumentStored): Promise<boolean>;
  deleteNfeDocumentFromBackend(accessKey: string): Promise<boolean>;

  // Grupos e Subgrupos de Estoque
  loadProductGroups(): ProductGroup[];
  saveProductGroups(groups: ProductGroup[]): void;

  // Vendas
  loadSales(): Sale[];
  saveSale(sale: Sale): void;
  deleteSale(id: string): void;

  // Documentos Fiscais
  loadFiscalDocuments(): FiscalDocument[];
  saveFiscalDocument(doc: FiscalDocument): void;

  // Certificado Digital A1
  loadCertificateConfig(): CertificateConfig;
  saveCertificateConfig(config: CertificateConfig): void;

  // Gestão de Clientes CRM
  loadCustomers(): Customer[];
  saveCustomers(customers: Customer[]): void;
  loadCustomersAsync(): Promise<Customer[]>;
  saveCustomerToBackend(customer: Customer): Promise<boolean>;
  deleteCustomerFromBackend(id: string): Promise<boolean>;

  // Gestão de Fornecedores
  loadSuppliers(): Supplier[];
  saveSuppliers(suppliers: Supplier[]): void;

  // Gestão de Marcas
  loadBrands(): Brand[];
  saveBrands(brands: Brand[]): void;

  // Configuração de Impressão A4 (Orçamento)
  loadPrintConfig(): QuotationPrintConfig;
  savePrintConfig(config: QuotationPrintConfig): void;

  // Gestão de Usuários
  loadUsers(): AppUser[];
  saveUsers(users: AppUser[]): void;

  // Gestão de Transparência Fiscal (IBPT)
  loadIbptMetadata(): IbptMetadata;
  saveIbptMetadata(metadata: IbptMetadata): void;
  loadIbptEntries(): IbptTaxEntry[];
  saveIbptEntries(entries: IbptTaxEntry[]): void;

  // Backup e Histórico de Tabelas Importadas
  saveTableBackup(tipo: string, dadosAnteriores: unknown, descricao: string): void;
  loadTableBackups(): Array<{ id: string; tipo: string; dataHora: string; descricao: string; dados: unknown }>;
  restoreTableBackup(backupId: string): boolean;

  // Backup e Migração
  exportBackup(): string;
  importBackup(jsonData: string): boolean;
  clearAll(): void;
}

// Chaves de armazenamento versionadas
const STORAGE_KEYS = {
  PRODUCTS: 'fiscal_engine_products_v2',
  ACTIVE_QUOTE: 'fiscal_engine_active_quote_v2',
  QUOTES_HISTORY: 'fiscal_engine_quotes_history_v2',
  LEGACY_PRODUCTS: 'estoque_produtos_v1',
  COMPANY_CONFIG: 'tax_engine_company_v1',
  TAX_RULES: 'tax_engine_rules_v1',
  NCMS: 'tax_engine_ncms_v1',
  CFOPS: 'tax_engine_cfops_v1',
  CESTS: 'tax_engine_cests_v1',
  CST_CSOSN: 'tax_engine_cst_csosn_v1',
  CCLASSTRIB: 'tax_engine_cclasstrib_v1',
  UF_RATES: 'tax_engine_uf_rates_v1',
  AUDIT_LOGS: 'tax_engine_audit_v1',
  NFE_DOCUMENTS: 'nfeDocuments_v1',
  STOCK_MOVEMENTS: 'stockMovements_v1',
  PRODUCT_GROUPS: 'productGroups_v1',
  SALES: 'sales_v1',
  FISCAL_DOCUMENTS: 'fiscalDocuments_v1',
  CERTIFICATE_CONFIG: 'certificateConfig_v1',
  CUSTOMERS: 'customers_v1',
  SUPPLIERS: 'suppliers_v1',
  BRANDS: 'brands_v1',
  PRINT_CONFIG: 'quotationPrintConfig_v1',
  USERS: 'app_users_v1',
  IBPT_METADATA: 'ibpt_metadata_v1',
  IBPT_ENTRIES: 'ibpt_entries_v1',
  TABLE_BACKUPS: 'tax_table_backups_v1',
};

class LocalStorageFiscalAdapter implements FiscalStorageAdapter {
  constructor() {
    this.sanitizeLegacyTestData();
  }

  private sanitizeLegacyTestData(): void {
    try {
      // Limpa dados de teste legados caso ainda existam no cache do navegador
      const prodData = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
      if (prodData && (prodData.includes('NOTE-DELL-G15') || prodData.includes('SMART-S24'))) {
        localStorage.removeItem(STORAGE_KEYS.PRODUCTS);
        localStorage.removeItem(STORAGE_KEYS.LEGACY_PRODUCTS);
      }
      const custData = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
      if (custData && custData.includes('CLI-001')) {
        localStorage.removeItem(STORAGE_KEYS.CUSTOMERS);
      }
      const suppData = localStorage.getItem(STORAGE_KEYS.SUPPLIERS);
      if (suppData && suppData.includes('FORN-001')) {
        localStorage.removeItem(STORAGE_KEYS.SUPPLIERS);
      }
      const nfeData = localStorage.getItem(STORAGE_KEYS.NFE_DOCUMENTS);
      if (nfeData && nfeData.includes('35260957896899000185550010000842011002345678')) {
        localStorage.removeItem(STORAGE_KEYS.NFE_DOCUMENTS);
      }
      const quoteData = localStorage.getItem(STORAGE_KEYS.QUOTES_HISTORY);
      if (quoteData && quoteData.includes('ORC-2026-0001')) {
        localStorage.removeItem(STORAGE_KEYS.QUOTES_HISTORY);
      }
      const brandData = localStorage.getItem(STORAGE_KEYS.BRANDS);
      if (brandData && brandData.includes('BRD-001')) {
        localStorage.removeItem(STORAGE_KEYS.BRANDS);
      }
      const compData = localStorage.getItem(STORAGE_KEYS.COMPANY_CONFIG);
      if (compData && compData.includes('DISTRIBUIDORA BRASIL DE MERCADORIAS LTDA')) {
        localStorage.removeItem(STORAGE_KEYS.COMPANY_CONFIG);
      }
      const salesData = localStorage.getItem(STORAGE_KEYS.SALES);
      if (salesData && salesData.includes('VEND-2026-0001')) {
        localStorage.removeItem(STORAGE_KEYS.SALES);
      }
      const movData = localStorage.getItem(STORAGE_KEYS.STOCK_MOVEMENTS);
      if (movData && movData.includes('MOV-001')) {
        localStorage.removeItem(STORAGE_KEYS.STOCK_MOVEMENTS);
      }
    } catch {
      // Ignora erro em ambientes restritos
    }
  }

  loadProducts(): ProdutoOutput[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }

      const legacyData = localStorage.getItem(STORAGE_KEYS.LEGACY_PRODUCTS);
      if (legacyData) {
        const parsedLegacy = JSON.parse(legacyData);
        if (Array.isArray(parsedLegacy)) {
          this.saveProducts(parsedLegacy);
          return parsedLegacy;
        }
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar produtos do localStorage:', err);
    }

    this.saveProducts(INITIAL_PRODUCTS);
    return INITIAL_PRODUCTS;
  }

  saveProducts(products: ProdutoOutput[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar produtos no localStorage:', err);
    }
  }

  /**
   * Consulta os produtos do PostgreSQL Neon via API autenticada.
   * Se o backend estiver conectado e responder com sucesso, atualiza o cache local
   * e retorna os dados oficiais da nuvem.
   */
  async loadProductsAsync(): Promise<ProdutoOutput[]> {
    try {
      const response = await fetchWithAuth('/api/products');
      if (response.ok) {
        const json = await response.json();
        if (json.success && Array.isArray(json.data)) {
          // Atualiza cache local com a fonte oficial do Neon
          this.saveProducts(json.data);
          return json.data;
        }
      }
    } catch (err) {
      console.warn('[StorageService] Conexão remota /api/products indisponível, usando cache local:', err);
    }
    return this.loadProducts();
  }

  /**
   * Persiste produto diretamente no PostgreSQL Neon associado ao Firebase UID autenticado.
   */
  async saveProductToBackend(product: ProdutoOutput): Promise<boolean> {
    try {
      const response = await fetchWithAuth('/api/products', {
        method: 'POST',
        body: JSON.stringify(product),
      });
      return response.ok;
    } catch (err) {
      console.error('[StorageService] Erro ao persistir produto no backend Neon:', err);
      return false;
    }
  }

  /**
   * Remove produto do PostgreSQL Neon assegurando que pertence ao Firebase UID autenticado.
   */
  async deleteProductFromBackend(sku: string): Promise<boolean> {
    try {
      const response = await fetchWithAuth(`/api/products/${encodeURIComponent(sku)}`, {
        method: 'DELETE',
      });
      return response.ok;
    } catch (err) {
      console.error('[StorageService] Erro ao excluir produto no backend Neon:', err);
      return false;
    }
  }

  loadActiveQuote(): OrcamentoDetalhado | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ACTIVE_QUOTE);
      if (data) {
        return JSON.parse(data);
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar orçamento ativo:', err);
    }
    return null;
  }

  saveActiveQuote(quote: OrcamentoDetalhado): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_QUOTE, JSON.stringify(quote));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar orçamento ativo:', err);
    }
  }

  loadQuotesHistory(): OrcamentoDetalhado[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.QUOTES_HISTORY);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar histórico de orçamentos:', err);
    }
    return [];
  }

  saveQuoteToHistory(quote: OrcamentoDetalhado): void {
    try {
      const history = this.loadQuotesHistory();
      const existingIndex = history.findIndex(
        (q) => q.numero_orcamento === quote.numero_orcamento
      );
      let updated: OrcamentoDetalhado[];
      if (existingIndex >= 0) {
        updated = [...history];
        updated[existingIndex] = quote;
      } else {
        updated = [quote, ...history];
      }
      localStorage.setItem(STORAGE_KEYS.QUOTES_HISTORY, JSON.stringify(updated));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar no histórico de orçamentos:', err);
    }
  }

  deleteQuoteFromHistory(numeroOrcamento: string): void {
    try {
      const history = this.loadQuotesHistory();
      const filtered = history.filter((q) => q.numero_orcamento !== numeroOrcamento);
      localStorage.setItem(STORAGE_KEYS.QUOTES_HISTORY, JSON.stringify(filtered));
    } catch (err) {
      console.error('[StorageService] Erro ao excluir do histórico:', err);
    }
  }

  // --- GESTÃO FISCAL CENTRAL ---

  loadCompanyConfig(): FiscalCompany {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.COMPANY_CONFIG);
      if (data) {
        return JSON.parse(data);
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar empresa:', err);
    }
    this.saveCompanyConfig(INITIAL_COMPANY_CONFIG);
    return INITIAL_COMPANY_CONFIG;
  }

  saveCompanyConfig(company: FiscalCompany): void {
    try {
      localStorage.setItem(STORAGE_KEYS.COMPANY_CONFIG, JSON.stringify(company));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar empresa:', err);
    }
  }

  loadTaxRules(): TaxRule[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TAX_RULES);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar regras fiscais:', err);
    }
    this.saveTaxRules(INITIAL_TAX_RULES);
    return INITIAL_TAX_RULES;
  }

  saveTaxRules(rules: TaxRule[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.TAX_RULES, JSON.stringify(rules));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar regras fiscais:', err);
    }
  }

  loadNcms(): NcmEntry[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.NCMS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar NCMs:', err);
    }
    this.saveNcms(INITIAL_NCMS);
    return INITIAL_NCMS;
  }

  saveNcms(ncms: NcmEntry[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.NCMS, JSON.stringify(ncms));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar NCMs:', err);
    }
  }

  loadCfops(): CfopEntry[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CFOPS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar CFOPs:', err);
    }
    this.saveCfops(INITIAL_CFOPS);
    return INITIAL_CFOPS;
  }

  saveCfops(cfops: CfopEntry[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CFOPS, JSON.stringify(cfops));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar CFOPs:', err);
    }
  }

  loadCests(): CestEntry[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CESTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar CESTs:', err);
    }
    this.saveCests(INITIAL_CESTS);
    return INITIAL_CESTS;
  }

  saveCests(cests: CestEntry[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CESTS, JSON.stringify(cests));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar CESTs:', err);
    }
  }

  loadCstCsosn(): CstCsosnEntry[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CST_CSOSN);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar CST/CSOSN:', err);
    }
    this.saveCstCsosn(INITIAL_CST_CSOSN);
    return INITIAL_CST_CSOSN;
  }

  saveCstCsosn(items: CstCsosnEntry[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CST_CSOSN, JSON.stringify(items));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar CST/CSOSN:', err);
    }
  }

  loadCClassTrib(): CClassTribEntry[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CCLASSTRIB);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar cClassTrib:', err);
    }
    this.saveCClassTrib(INITIAL_CCLASSTRIB);
    return INITIAL_CCLASSTRIB;
  }

  saveCClassTrib(items: CClassTribEntry[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CCLASSTRIB, JSON.stringify(items));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar cClassTrib:', err);
    }
  }

  loadUfRates(): UfTaxRateEntry[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.UF_RATES);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar matriz de UF:', err);
    }
    this.saveUfRates(INITIAL_UF_RATES);
    return INITIAL_UF_RATES;
  }

  saveUfRates(items: UfTaxRateEntry[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.UF_RATES, JSON.stringify(items));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar matriz de UF:', err);
    }
  }

  loadAuditLogs(): TaxAuditLog[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar logs de auditoria:', err);
    }
    this.saveAuditLog(INITIAL_AUDIT_LOGS[0]);
    return INITIAL_AUDIT_LOGS;
  }

  saveAuditLog(log: TaxAuditLog): void {
    try {
      const logs = this.loadAuditLogs();
      const updated = [log, ...logs.filter((l) => l.id !== log.id)].slice(0, 500);
      localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(updated));
    } catch (err) {
      console.error('[StorageService] Erro ao registrar log de auditoria:', err);
    }
  }

  // --- RASTREABILIDADE E MOVIMENTAÇÕES DE ESTOQUE ---

  loadStockMovements(): StockMovement[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.STOCK_MOVEMENTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar movimentações de estoque:', err);
    }
    return [];
  }

  loadStockMovementsByProduct(productIdOrSku: string): StockMovement[] {
    const movements = this.loadStockMovements();
    const target = (productIdOrSku || '').trim().toLowerCase();
    return movements.filter(
      (m) => (m.productId || '').toLowerCase() === target
    );
  }

  saveStockMovement(movement: StockMovement): void {
    try {
      const movements = this.loadStockMovements();
      const updated = [movement, ...movements.filter((m) => m.id !== movement.id)];
      localStorage.setItem(STORAGE_KEYS.STOCK_MOVEMENTS, JSON.stringify(updated));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar movimentação de estoque:', err);
    }
  }

  saveStockMovementsBatch(newMovements: StockMovement[]): void {
    try {
      const movements = this.loadStockMovements();
      const newIds = new Set(newMovements.map((m) => m.id));
      const filteredOld = movements.filter((m) => !newIds.has(m.id));
      const updated = [...newMovements, ...filteredOld];
      localStorage.setItem(STORAGE_KEYS.STOCK_MOVEMENTS, JSON.stringify(updated));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar lote de movimentações:', err);
    }
  }

  deleteStockMovementsByNfe(accessKey: string): void {
    try {
      const movements = this.loadStockMovements();
      const filtered = movements.filter(
        (m) => m.nfeAccessKey !== accessKey && m.nfeId !== accessKey
      );
      localStorage.setItem(STORAGE_KEYS.STOCK_MOVEMENTS, JSON.stringify(filtered));
    } catch (err) {
      console.error('[StorageService] Erro ao excluir movimentações de NF-e:', err);
    }
  }

  // --- DOCUMENTOS NF-e ARMAZENADOS ---

  loadNfeDocuments(): NfeDocumentStored[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.NFE_DOCUMENTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar documentos NF-e:', err);
    }
    return [];
  }

  saveNfeDocument(doc: NfeDocumentStored): void {
    try {
      const docs = this.loadNfeDocuments();
      const existingIdx = docs.findIndex((d) => d.accessKey === doc.accessKey || d.id === doc.id);
      let updated: NfeDocumentStored[];
      if (existingIdx >= 0) {
        updated = [...docs];
        updated[existingIdx] = doc;
      } else {
        updated = [doc, ...docs];
      }
      localStorage.setItem(STORAGE_KEYS.NFE_DOCUMENTS, JSON.stringify(updated));
      // Persiste assincronamente no PostgreSQL Neon
      this.saveNfeDocumentToBackend(doc);
    } catch (err) {
      console.error('[StorageService] Erro ao salvar documento NF-e:', err);
    }
  }

  deleteNfeDocument(accessKey: string): void {
    try {
      const docs = this.loadNfeDocuments();
      const filtered = docs.filter((d) => d.accessKey !== accessKey && d.id !== accessKey);
      localStorage.setItem(STORAGE_KEYS.NFE_DOCUMENTS, JSON.stringify(filtered));
      // Remove assincronamente do PostgreSQL Neon
      this.deleteNfeDocumentFromBackend(accessKey);
    } catch (err) {
      console.error('[StorageService] Erro ao excluir NF-e:', err);
    }
  }

  findNfeByAccessKey(accessKey: string): NfeDocumentStored | undefined {
    const cleanKey = accessKey.trim().replace(/^NFe/i, '');
    const docs = this.loadNfeDocuments();
    return docs.find(
      (d) => d.accessKey === cleanKey || d.accessKey.includes(cleanKey) || d.number === cleanKey
    );
  }

  /**
   * Consulta os documentos NF-e armazenados no PostgreSQL Neon via API autenticada
   */
  async loadNfeDocumentsAsync(): Promise<NfeDocumentStored[]> {
    try {
      const response = await fetchWithAuth('/api/nfe');
      if (response.ok) {
        const json = await response.json();
        if (json.success && Array.isArray(json.data)) {
          // Atualiza cache local com a fonte oficial do Neon
          localStorage.setItem(STORAGE_KEYS.NFE_DOCUMENTS, JSON.stringify(json.data));
          return json.data;
        }
      }
    } catch (err) {
      console.warn('[StorageService] Conexão remota /api/nfe indisponível, usando cache local:', err);
    }
    return this.loadNfeDocuments();
  }

  /**
   * Persiste documento NF-e diretamente no PostgreSQL Neon
   */
  async saveNfeDocumentToBackend(doc: NfeDocumentStored): Promise<boolean> {
    try {
      const response = await fetchWithAuth('/api/nfe', {
        method: 'POST',
        body: JSON.stringify(doc),
      });
      return response.ok;
    } catch (err) {
      console.error('[StorageService] Erro ao persistir NF-e no backend Neon:', err);
      return false;
    }
  }

  /**
   * Remove documento NF-e do PostgreSQL Neon
   */
  async deleteNfeDocumentFromBackend(accessKey: string): Promise<boolean> {
    try {
      const response = await fetchWithAuth(`/api/nfe/${encodeURIComponent(accessKey)}`, {
        method: 'DELETE',
      });
      return response.ok;
    } catch (err) {
      console.error('[StorageService] Erro ao excluir NF-e no backend Neon:', err);
      return false;
    }
  }

  // --- GRUPOS E SUBGRUPOS ---

  loadProductGroups(): ProductGroup[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PRODUCT_GROUPS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar grupos de produtos:', err);
    }
    this.saveProductGroups(INITIAL_PRODUCT_GROUPS);
    return INITIAL_PRODUCT_GROUPS;
  }

  saveProductGroups(groups: ProductGroup[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.PRODUCT_GROUPS, JSON.stringify(groups));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar grupos de produtos:', err);
    }
  }

  // --- VENDAS ---

  loadSales(): Sale[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SALES);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar vendas:', err);
    }
    return [];
  }

  saveSale(sale: Sale): void {
    try {
      const sales = this.loadSales();
      const idx = sales.findIndex((s) => s.id === sale.id);
      let updated: Sale[];
      if (idx >= 0) {
        updated = [...sales];
        updated[idx] = sale;
      } else {
        updated = [sale, ...sales];
      }
      localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(updated));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar venda:', err);
    }
  }

  deleteSale(id: string): void {
    try {
      const sales = this.loadSales();
      const filtered = sales.filter((s) => s.id !== id);
      localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(filtered));
    } catch (err) {
      console.error('[StorageService] Erro ao excluir venda:', err);
    }
  }

  // --- DOCUMENTOS FISCAIS GENÉRICOS ---

  loadFiscalDocuments(): FiscalDocument[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.FISCAL_DOCUMENTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar documentos fiscais:', err);
    }
    return [];
  }

  saveFiscalDocument(doc: FiscalDocument): void {
    try {
      const docs = this.loadFiscalDocuments();
      const idx = docs.findIndex((d) => d.id === doc.id);
      let updated: FiscalDocument[];
      if (idx >= 0) {
        updated = [...docs];
        updated[idx] = doc;
      } else {
        updated = [doc, ...docs];
      }
      localStorage.setItem(STORAGE_KEYS.FISCAL_DOCUMENTS, JSON.stringify(updated));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar documento fiscal:', err);
    }
  }

  // --- CERTIFICADO DIGITAL A1 (CONFIGURAÇÃO SEM SENHA) ---

  loadCertificateConfig(): CertificateConfig {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CERTIFICATE_CONFIG);
      if (data) {
        return JSON.parse(data);
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar configuração de certificado:', err);
    }
    this.saveCertificateConfig(INITIAL_CERTIFICATE_CONFIG);
    return INITIAL_CERTIFICATE_CONFIG;
  }

  saveCertificateConfig(config: CertificateConfig): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CERTIFICATE_CONFIG, JSON.stringify(config));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar configuração de certificado:', err);
    }
  }

  // --- GESTÃO DE CLIENTES CRM ---

  loadCustomers(): Customer[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar clientes:', err);
    }
    return [];
  }

  saveCustomers(customers: Customer[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar clientes:', err);
    }
  }

  /**
   * Consulta os clientes do PostgreSQL Neon via API autenticada.
   * Se o backend responder com sucesso, atualiza o cache local e retorna os dados da nuvem.
   */
  async loadCustomersAsync(): Promise<Customer[]> {
    try {
      const response = await fetchWithAuth('/api/customers');
      if (response.ok) {
        const json = await response.json();
        if (json.success && Array.isArray(json.data)) {
          this.saveCustomers(json.data);
          return json.data;
        }
      }
    } catch (err) {
      console.warn('[StorageService] Conexão remota /api/customers indisponível, usando cache local:', err);
    }
    return this.loadCustomers();
  }

  /**
   * Persiste cliente diretamente no PostgreSQL Neon associado ao Firebase UID autenticado.
   */
  async saveCustomerToBackend(customer: Customer): Promise<boolean> {
    try {
      const response = await fetchWithAuth('/api/customers', {
        method: 'POST',
        body: JSON.stringify(customer),
      });
      return response.ok;
    } catch (err) {
      console.error('[StorageService] Erro ao persistir cliente no backend Neon:', err);
      return false;
    }
  }

  /**
   * Remove cliente do PostgreSQL Neon assegurando que pertence ao Firebase UID autenticado.
   */
  async deleteCustomerFromBackend(id: string): Promise<boolean> {
    try {
      const response = await fetchWithAuth(`/api/customers/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      return response.ok;
    } catch (err) {
      console.error('[StorageService] Erro ao excluir cliente no backend Neon:', err);
      return false;
    }
  }

  // --- GESTÃO DE FORNECEDORES ---

  loadSuppliers(): Supplier[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SUPPLIERS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar fornecedores:', err);
    }
    return [];
  }

  saveSuppliers(suppliers: Supplier[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(suppliers));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar fornecedores:', err);
    }
  }

  // --- GESTÃO DE MARCAS ---

  loadBrands(): Brand[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.BRANDS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar marcas:', err);
    }
    return [];
  }

  saveBrands(brands: Brand[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.BRANDS, JSON.stringify(brands));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar marcas:', err);
    }
  }

  // --- CONFIGURAÇÃO DE IMPRESSÃO A4 ---

  loadPrintConfig(): QuotationPrintConfig {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PRINT_CONFIG);
      if (data) {
        return JSON.parse(data);
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar print config:', err);
    }
    this.savePrintConfig(DEFAULT_PRINT_CONFIG);
    return DEFAULT_PRINT_CONFIG;
  }

  savePrintConfig(config: QuotationPrintConfig): void {
    try {
      localStorage.setItem(STORAGE_KEYS.PRINT_CONFIG, JSON.stringify(config));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar print config:', err);
    }
  }

  loadUsers(): AppUser[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USERS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar usuários:', err);
    }
    return [];
  }

  saveUsers(users: AppUser[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar usuários:', err);
    }
  }

  // --- IBPT (Lei 12.741/2012) ---
  loadIbptMetadata(): IbptMetadata {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.IBPT_METADATA);
      if (data) {
        return JSON.parse(data);
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar metadados IBPT:', err);
    }
    return INITIAL_IBPT_METADATA;
  }

  saveIbptMetadata(metadata: IbptMetadata): void {
    try {
      localStorage.setItem(STORAGE_KEYS.IBPT_METADATA, JSON.stringify(metadata));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar metadados IBPT:', err);
    }
  }

  loadIbptEntries(): IbptTaxEntry[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.IBPT_ENTRIES);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar alíquotas IBPT:', err);
    }
    return DEFAULT_IBPT_ENTRIES;
  }

  saveIbptEntries(entries: IbptTaxEntry[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.IBPT_ENTRIES, JSON.stringify(entries));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar alíquotas IBPT:', err);
    }
  }

  // --- Histórico e Backup de Tabelas Importadas ---
  saveTableBackup(tipo: string, dadosAnteriores: unknown, descricao: string): void {
    try {
      const backups = this.loadTableBackups();
      const novoBackup = {
        id: `BCK-${tipo}-${Date.now()}`,
        tipo,
        dataHora: new Date().toISOString(),
        descricao,
        dados: dadosAnteriores,
      };
      const atualizados = [novoBackup, ...backups.slice(0, 9)]; // Mantém até 10 versões de backup
      localStorage.setItem(STORAGE_KEYS.TABLE_BACKUPS, JSON.stringify(atualizados));
    } catch (err) {
      console.error('[StorageService] Erro ao salvar backup de tabela fiscal:', err);
    }
  }

  loadTableBackups(): Array<{ id: string; tipo: string; dataHora: string; descricao: string; dados: unknown }> {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TABLE_BACKUPS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('[StorageService] Erro ao carregar backups de tabelas:', err);
    }
    return [];
  }

  restoreTableBackup(backupId: string): boolean {
    try {
      const backups = this.loadTableBackups();
      const bck = backups.find((b) => b.id === backupId);
      if (!bck) return false;

      if (bck.tipo === 'IBPT') {
        if (bck.dados && typeof bck.dados === 'object') {
          const d = bck.dados as { metadata?: IbptMetadata; entries?: IbptTaxEntry[] };
          if (d.metadata) this.saveIbptMetadata(d.metadata);
          if (d.entries) this.saveIbptEntries(d.entries);
          return true;
        }
      } else if (bck.tipo === 'NCM') {
        if (Array.isArray(bck.dados)) {
          this.saveNcms(bck.dados as NcmEntry[]);
          return true;
        }
      } else if (bck.tipo === 'UF_MATRIX') {
        if (Array.isArray(bck.dados)) {
          this.saveUfRates(bck.dados as UfTaxRateEntry[]);
          return true;
        }
      } else if (bck.tipo === 'TAX_RULES') {
        if (Array.isArray(bck.dados)) {
          this.saveTaxRules(bck.dados as TaxRule[]);
          return true;
        }
      }
    } catch (err) {
      console.error('[StorageService] Erro ao restaurar backup fiscal:', err);
    }
    return false;
  }

  exportBackup(): string {
    const backup = {
      timestamp: new Date().toISOString(),
      version: '3.1.0',
      company: this.loadCompanyConfig(),
      rules: this.loadTaxRules(),
      ncms: this.loadNcms(),
      cfops: this.loadCfops(),
      cests: this.loadCests(),
      cstCsosn: this.loadCstCsosn(),
      cClassTrib: this.loadCClassTrib(),
      ufRates: this.loadUfRates(),
      auditLogs: this.loadAuditLogs(),
      products: this.loadProducts(),
      activeQuote: this.loadActiveQuote(),
      quotesHistory: this.loadQuotesHistory(),
      nfeDocuments: this.loadNfeDocuments(),
      stockMovements: this.loadStockMovements(),
      productGroups: this.loadProductGroups(),
      sales: this.loadSales(),
      fiscalDocuments: this.loadFiscalDocuments(),
      certificateConfig: this.loadCertificateConfig(),
      customers: this.loadCustomers(),
      suppliers: this.loadSuppliers(),
      brands: this.loadBrands(),
      printConfig: this.loadPrintConfig(),
      users: this.loadUsers(),
    };
    return JSON.stringify(backup, null, 2);
  }

  importBackup(jsonData: string): boolean {
    try {
      const parsed = JSON.parse(jsonData);
      if (parsed) {
        if (parsed.company) this.saveCompanyConfig(parsed.company);
        if (parsed.rules && Array.isArray(parsed.rules)) this.saveTaxRules(parsed.rules);
        if (parsed.ncms && Array.isArray(parsed.ncms)) this.saveNcms(parsed.ncms);
        if (parsed.cfops && Array.isArray(parsed.cfops)) this.saveCfops(parsed.cfops);
        if (parsed.cests && Array.isArray(parsed.cests)) this.saveCests(parsed.cests);
        if (parsed.cstCsosn && Array.isArray(parsed.cstCsosn)) this.saveCstCsosn(parsed.cstCsosn);
        if (parsed.cClassTrib && Array.isArray(parsed.cClassTrib)) this.saveCClassTrib(parsed.cClassTrib);
        if (parsed.ufRates && Array.isArray(parsed.ufRates)) this.saveUfRates(parsed.ufRates);
        if (parsed.products && Array.isArray(parsed.products)) this.saveProducts(parsed.products);
        if (parsed.activeQuote) this.saveActiveQuote(parsed.activeQuote);
        if (parsed.quotesHistory && Array.isArray(parsed.quotesHistory)) {
          localStorage.setItem(STORAGE_KEYS.QUOTES_HISTORY, JSON.stringify(parsed.quotesHistory));
        }
        if (parsed.nfeDocuments && Array.isArray(parsed.nfeDocuments)) {
          localStorage.setItem(STORAGE_KEYS.NFE_DOCUMENTS, JSON.stringify(parsed.nfeDocuments));
        }
        if (parsed.stockMovements && Array.isArray(parsed.stockMovements)) {
          localStorage.setItem(STORAGE_KEYS.STOCK_MOVEMENTS, JSON.stringify(parsed.stockMovements));
        }
        if (parsed.productGroups && Array.isArray(parsed.productGroups)) {
          this.saveProductGroups(parsed.productGroups);
        }
        if (parsed.sales && Array.isArray(parsed.sales)) {
          localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(parsed.sales));
        }
        if (parsed.fiscalDocuments && Array.isArray(parsed.fiscalDocuments)) {
          localStorage.setItem(STORAGE_KEYS.FISCAL_DOCUMENTS, JSON.stringify(parsed.fiscalDocuments));
        }
        if (parsed.certificateConfig) {
          this.saveCertificateConfig(parsed.certificateConfig);
        }
        if (parsed.customers && Array.isArray(parsed.customers)) {
          this.saveCustomers(parsed.customers);
        }
        if (parsed.suppliers && Array.isArray(parsed.suppliers)) {
          this.saveSuppliers(parsed.suppliers);
        }
        if (parsed.brands && Array.isArray(parsed.brands)) {
          this.saveBrands(parsed.brands);
        }
        if (parsed.printConfig) {
          this.savePrintConfig(parsed.printConfig);
        }
        if (parsed.users && Array.isArray(parsed.users)) {
          this.saveUsers(parsed.users);
        }
        return true;
      }
    } catch (err) {
      console.error('[StorageService] Falha ao importar backup:', err);
    }
    return false;
  }

  clearAll(): void {
    try {
      Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
    } catch (err) {
      console.error('[StorageService] Erro ao limpar armazenamento:', err);
    }
  }
}

// Instância singleton do serviço de persistência
export const storageService: FiscalStorageAdapter = new LocalStorageFiscalAdapter();

