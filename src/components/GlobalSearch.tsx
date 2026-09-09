import React, { useState, useMemo } from 'react';
import { storageService } from '../services/storageService';
import { Customer, Supplier, Brand, ProdutoOutput, ProductGroup } from '../types';
import {
  Search,
  Users,
  Truck,
  Package,
  Tag,
  FolderTree,
  Eye,
  Edit2,
  FileSpreadsheet,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { formatCurrencyBRL } from '../utils/calculator';

type SearchCategory =
  | 'ALL'
  | 'CLIENTE'
  | 'FORNECEDOR'
  | 'PRODUTO'
  | 'MARCA'
  | 'GRUPO'
  | 'SKU'
  | 'CODIGO_BARRAS'
  | 'CPF_CNPJ'
  | 'NCM'
  | 'CEST';

interface SearchResultItem {
  id: string;
  category: 'Cliente' | 'Fornecedor' | 'Produto' | 'Marca' | 'Grupo';
  title: string;
  subtitle: string;
  codeOrDocument: string;
  detail: string;
  rawItem: any;
}

interface GlobalSearchProps {
  products?: ProdutoOutput[];
  onSelectProduct?: (produto: ProdutoOutput) => void;
  onNavigateToTab?: (tab: any, itemRef?: any) => void;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({
  products: passedProducts,
  onSelectProduct,
  onNavigateToTab,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<SearchCategory>('ALL');

  // Dados carregados do storage
  const customers = useMemo(() => storageService.loadCustomers(), []);
  const suppliers = useMemo(() => storageService.loadSuppliers(), []);
  const storedProducts = useMemo(() => storageService.loadProducts(), []);
  const products = passedProducts && passedProducts.length > 0 ? passedProducts : storedProducts;
  const brands = useMemo(() => storageService.loadBrands(), []);
  const groups = useMemo(() => storageService.loadProductGroups(), []);

  // Busca e Unificação
  const results = useMemo<SearchResultItem[]>(() => {
    if (!searchTerm.trim()) return [];
    const q = searchTerm.toLowerCase().trim();

    const items: SearchResultItem[] = [];

    // Clientes
    if (['ALL', 'CLIENTE', 'CPF_CNPJ'].includes(selectedCategory)) {
      customers.forEach((c) => {
        const matchesName = c.nomeRazaoSocial.toLowerCase().includes(q) || (c.nomeFantasia && c.nomeFantasia.toLowerCase().includes(q));
        const matchesDoc = c.cpfCnpj.includes(q);
        const matchesCity = c.municipio.toLowerCase().includes(q);

        if (
          (selectedCategory === 'CPF_CNPJ' && matchesDoc) ||
          (selectedCategory !== 'CPF_CNPJ' && (matchesName || matchesDoc || matchesCity))
        ) {
          items.push({
            id: c.id,
            category: 'Cliente',
            title: c.nomeRazaoSocial,
            subtitle: c.nomeFantasia || `${c.municipio} - ${c.uf}`,
            codeOrDocument: c.cpfCnpj,
            detail: `${c.tipoPessoa} • ${c.isContribuinteIcms ? 'Contribuinte ICMS' : 'Não Contribuinte'}`,
            rawItem: c,
          });
        }
      });
    }

    // Fornecedores
    if (['ALL', 'FORNECEDOR', 'CPF_CNPJ'].includes(selectedCategory)) {
      suppliers.forEach((s) => {
        const matchesName = s.razaoSocial.toLowerCase().includes(q) || (s.nomeFantasia && s.nomeFantasia.toLowerCase().includes(q));
        const matchesDoc = s.cnpj.includes(q) || (s.cpfCnpj && s.cpfCnpj.includes(q));

        if (
          (selectedCategory === 'CPF_CNPJ' && matchesDoc) ||
          (selectedCategory !== 'CPF_CNPJ' && (matchesName || matchesDoc))
        ) {
          items.push({
            id: s.id,
            category: 'Fornecedor',
            title: s.razaoSocial,
            subtitle: s.nomeFantasia || `${s.municipio} - ${s.uf}`,
            codeOrDocument: s.cnpj,
            detail: `Total Comprado: ${formatCurrencyBRL(s.valorTotalComprado || 0)}`,
            rawItem: s,
          });
        }
      });
    }

    // Produtos (ID, SKU, Descrição, Barras, NCM, CEST)
    if (['ALL', 'PRODUTO', 'SKU', 'CODIGO_BARRAS', 'NCM', 'CEST'].includes(selectedCategory)) {
      products.forEach((p) => {
        const prodId = (p.id || '').toLowerCase();
        const prodIdNum = (p.idProduto || '').toLowerCase();
        const matchesId = prodId.includes(q) || prodIdNum.includes(q);
        const matchesSku = p.sku.toLowerCase().includes(q);
        const matchesDesc = p.descricao.toLowerCase().includes(q);
        const matchesNcm = p.ncm.includes(q);
        const matchesCest = p.ncm.includes(q); // CEST ou NCM
        const matchesBar = p.codigoBarras ? p.codigoBarras.includes(q) : false;

        let match = false;
        if (selectedCategory === 'SKU') match = matchesSku || matchesId;
        else if (selectedCategory === 'CODIGO_BARRAS') match = matchesBar;
        else if (selectedCategory === 'NCM') match = matchesNcm;
        else if (selectedCategory === 'CEST') match = matchesCest;
        else match = matchesId || matchesSku || matchesDesc || matchesNcm || matchesBar;

        if (match) {
          const displayId = p.idProduto || p.id || p.sku;
          items.push({
            id: p.sku,
            category: 'Produto',
            title: p.descricao,
            subtitle: `ID: #${displayId} • SKU: ${p.sku} ${p.brandName ? `• Marca: ${p.brandName}` : ''}`,
            codeOrDocument: `NCM: ${p.ncm}`,
            detail: `Estoque: ${p.quantidade_estoque} un • Preço: ${formatCurrencyBRL(p.precificacao?.preco_venda_final ?? 0)}`,
            rawItem: p,
          });
        }
      });
    }

    // Marcas
    if (['ALL', 'MARCA'].includes(selectedCategory)) {
      brands.forEach((b) => {
        if (b.nome.toLowerCase().includes(q) || (b.fabricante && b.fabricante.toLowerCase().includes(q))) {
          items.push({
            id: b.id,
            category: 'Marca',
            title: b.nome,
            subtitle: b.fabricante || 'Fabricante não informado',
            codeOrDocument: b.id,
            detail: b.ativo ? 'Marca Ativa' : 'Inativa',
            rawItem: b,
          });
        }
      });
    }

    // Grupos e Subgrupos
    if (['ALL', 'GRUPO'].includes(selectedCategory)) {
      groups.forEach((g) => {
        const matchesGroup = g.nome.toLowerCase().includes(q);
        const matchesSub = g.subgrupos?.some((sg) => sg.nome.toLowerCase().includes(q));

        if (matchesGroup || matchesSub) {
          items.push({
            id: g.id,
            category: 'Grupo',
            title: g.nome,
            subtitle: `${g.subgrupos?.length || 0} subgrupos vinculados`,
            codeOrDocument: g.id,
            detail: g.descricao || 'Grupo de produtos do catálogo',
            rawItem: g,
          });
        }
      });
    }

    return items;
  }, [searchTerm, selectedCategory, customers, suppliers, products, brands, groups]);

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case 'Cliente':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20"><Users className="w-3 h-3 mr-1" /> Cliente</span>;
      case 'Fornecedor':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20"><Truck className="w-3 h-3 mr-1" /> Fornecedor</span>;
      case 'Produto':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"><Package className="w-3 h-3 mr-1" /> Produto</span>;
      case 'Marca':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20"><Tag className="w-3 h-3 mr-1" /> Marca</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-500/10 text-slate-400 border border-slate-500/20"><FolderTree className="w-3 h-3 mr-1" /> Grupo</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center space-x-2">
          <Search className="w-6 h-6 text-teal-500" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Pesquisa Centralizada do ERP</h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Localize rapidamente Clientes, Fornecedores, Produtos, Marcas, Grupos, SKUs, Códigos de Barras, CPF/CNPJ ou NCM
        </p>
      </div>

      {/* Caixa de Pesquisa e Seletor de Tipo */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            autoFocus
            placeholder="Digite o que deseja pesquisar..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-200 dark:bg-slate-700"
            >
              Limpar
            </button>
          )}
        </div>

        {/* Filtros por Categoria de Busca */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400 font-semibold mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Pesquisar em:
          </span>
          {[
            { key: 'ALL', label: 'Todos os Registros' },
            { key: 'CLIENTE', label: 'Cliente' },
            { key: 'FORNECEDOR', label: 'Fornecedor' },
            { key: 'PRODUTO', label: 'Produto' },
            { key: 'SKU', label: 'SKU' },
            { key: 'CODIGO_BARRAS', label: 'Código de Barras' },
            { key: 'CPF_CNPJ', label: 'CPF / CNPJ' },
            { key: 'MARCA', label: 'Marca' },
            { key: 'GRUPO', label: 'Grupo / Subgrupo' },
            { key: 'NCM', label: 'NCM' },
          ].map((cat) => (
            <button
              key={cat.key}
              onClick={() => setSelectedCategory(cat.key as SearchCategory)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                selectedCategory === cat.key
                  ? 'bg-teal-600 text-white font-bold shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Resultados */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Resultados encontrados: <strong className="text-white">{results.length}</strong></span>
          {searchTerm && <span>Termo: <strong className="text-teal-400 font-mono">"{searchTerm}"</strong></span>}
        </div>

        {results.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            {searchTerm ? 'Nenhum registro encontrado para a busca.' : 'Digite um termo no campo acima para pesquisar em toda a base.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {results.map((item) => (
              <div
                key={`${item.category}-${item.id}`}
                className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-start space-x-3">
                  <div className="mt-0.5">{getCategoryBadge(item.category)}</div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">{item.title}</h4>
                    <div className="text-slate-400 text-xs mt-0.5 flex flex-wrap items-center gap-2">
                      <span>{item.subtitle}</span>
                      <span className="font-mono text-slate-300 bg-slate-800/80 px-1.5 py-0.2 rounded border border-slate-700/60">
                        {item.codeOrDocument}
                      </span>
                    </div>
                    <div className="text-[11px] text-emerald-400 font-medium mt-1">
                      {item.detail}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 self-end sm:self-center shrink-0">
                  <button
                    onClick={() => {
                      if (item.category === 'Produto' && onSelectProduct) {
                        onSelectProduct(item.rawItem);
                      } else if (onNavigateToTab) {
                        if (item.category === 'Cliente') onNavigateToTab('customers');
                        else if (item.category === 'Fornecedor') onNavigateToTab('suppliers');
                        else if (item.category === 'Produto') onNavigateToTab('stock');
                        else if (item.category === 'Marca') onNavigateToTab('brands');
                        else if (item.category === 'Grupo') onNavigateToTab('groups');
                      }
                    }}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-600 hover:text-white text-slate-600 dark:text-slate-200 transition-colors cursor-pointer font-semibold"
                  >
                    <span>Abrir Módulo</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
