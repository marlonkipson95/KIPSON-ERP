import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  FileSpreadsheet,
  Users,
  Truck,
  Package,
  FolderTree,
  Tag,
  Search,
  ArrowLeftRight,
  Receipt,
  FileCode,
  Scale,
  Calculator,
  ShieldCheck,
  BookOpen,
  BarChart3,
  Settings,
  UserCheck,
  ChevronDown,
  LogOut,
  CheckCircle2,
  Building2,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type ActiveTabType =
  | 'dashboard'
  | 'sales'
  | 'quote'
  | 'customers'
  | 'suppliers'
  | 'stock'
  | 'groups'
  | 'brands'
  | 'search'
  | 'movements'
  | 'nfe_manager'
  | 'xml_nfe'
  | 'fiscal_rules'
  | 'simulator'
  | 'tax_guide'
  | 'reports'
  | 'company_settings'
  | 'users';

interface HeaderProps {
  activeTab: ActiveTabType;
  setActiveTab: (tab: ActiveTabType) => void;
  stockCount: number;
  quoteItemCount: number;
  onOpenCertModal?: () => void;
  onOpenCompanyModal?: () => void;
  onNavigateToSalesReport?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  stockCount,
  quoteItemCount,
  onOpenCertModal,
  onOpenCompanyModal,
  onNavigateToSalesReport,
}) => {
  const { currentUser, logout, isEmailVerified } = useAuth();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Fecha dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectTab = (tab: ActiveTabType) => {
    setActiveTab(tab);
    setOpenDropdown(null);
    setMobileMenuOpen(false);
  };

  const isTabActiveInGroup = (groupTabs: ActiveTabType[]) => {
    return groupTabs.includes(activeTab);
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-3 gap-3">
          
          {/* Logo & Identidade Oficial KIPSON ERP 1.0 */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => handleSelectTab('dashboard')}>
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-emerald-950/40 shrink-0">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
                  <span>KIPSON ERP</span>
                  <span className="text-emerald-400 text-xs px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30">1.0</span>
                </h1>
                <span className="hidden md:inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  CBS • IBS • IPI
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium leading-tight">
                Gestão Comercial e Fiscal Inteligente
              </p>
            </div>
          </div>

          {/* Menu Desktop com Grupos Expansíveis / Colapsáveis */}
          <nav ref={menuRef} className="hidden xl:flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800/80 text-xs">
            
            {/* 1. PRINCIPAL (Dashboard) */}
            <button
              id="menu-dashboard-btn"
              onClick={() => handleSelectTab('dashboard')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-emerald-400" />
              <span>Dashboard</span>
            </button>

            {/* 2. COMERCIAL (Vendas & Orçamentos) */}
            <div className="relative">
              <button
                id="menu-comercial-btn"
                onClick={() => setOpenDropdown(openDropdown === 'comercial' ? null : 'comercial')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                  isTabActiveInGroup(['sales', 'quote'])
                    ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <ShoppingCart className="h-3.5 w-3.5 text-emerald-400" />
                <span>Comercial</span>
                {quoteItemCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500 text-slate-950 font-bold">
                    {quoteItemCount}
                  </span>
                )}
                <ChevronDown className={`h-3 w-3 text-slate-400 transition-transform ${openDropdown === 'comercial' ? 'rotate-180' : ''}`} />
              </button>

              {openDropdown === 'comercial' && (
                <div className="absolute left-0 mt-1.5 w-52 bg-slate-900 rounded-xl border border-slate-800 shadow-xl py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <button
                    onClick={() => handleSelectTab('sales')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'sales' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <ShoppingCart className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <div className="flex-1">
                      <div className="font-medium">Vendas & PDV</div>
                      <div className="text-[10px] text-slate-400">Balcão, caixa e baixa de estoque</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('quote')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'quote' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                    <div className="flex-1">
                      <div className="font-medium flex items-center justify-between">
                        <span>Orçamentos</span>
                        {quoteItemCount > 0 && (
                          <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1 rounded">
                            {quoteItemCount} itens
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400">Propostas e impressão A4</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      if (onNavigateToSalesReport) onNavigateToSalesReport();
                      else handleSelectTab('reports');
                      setOpenDropdown(null);
                    }}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'reports' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <BarChart3 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <div className="flex-1">
                      <div className="font-medium">Relatórios de Venda</div>
                      <div className="text-[10px] text-slate-400">Faturamento, lucro e margens</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* 3. CADASTRO (Clientes, Fornecedores, Produtos, Grupos, Marcas, Pesquisa) */}
            <div className="relative">
              <button
                id="menu-cadastro-btn"
                onClick={() => setOpenDropdown(openDropdown === 'cadastro' ? null : 'cadastro')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                  isTabActiveInGroup(['customers', 'suppliers', 'groups', 'brands', 'search'])
                    ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <Users className="h-3.5 w-3.5 text-emerald-400" />
                <span>Cadastro</span>
                <ChevronDown className={`h-3 w-3 text-slate-400 transition-transform ${openDropdown === 'cadastro' ? 'rotate-180' : ''}`} />
              </button>

              {openDropdown === 'cadastro' && (
                <div className="absolute left-0 mt-1.5 w-56 bg-slate-900 rounded-xl border border-slate-800 shadow-xl py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <button
                    onClick={() => handleSelectTab('customers')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'customers' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                    <div>
                      <div className="font-medium">Cadastro de Clientes</div>
                      <div className="text-[10px] text-slate-400">Pessoa Física & Jurídica dinâmico</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('suppliers')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'suppliers' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <Truck className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <div>
                      <div className="font-medium">Cadastro de Fornecedores</div>
                      <div className="text-[10px] text-slate-400">Vínculos de compra e NF-e</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('stock')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'stock' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <Package className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-medium">Cadastro de Produtos</div>
                      <div className="text-[10px] text-slate-400">Catálogo, SKU e precificação</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('groups')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'groups' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <FolderTree className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                    <div>
                      <div className="font-medium">Grupos e Subgrupos</div>
                      <div className="text-[10px] text-slate-400">Organização das categorias</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('brands')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'brands' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <Tag className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                    <div>
                      <div className="font-medium">Marcas</div>
                      <div className="text-[10px] text-slate-400">Entidade e fabricantes</div>
                    </div>
                  </button>

                  <div className="border-t border-slate-800 my-1"></div>

                  <button
                    onClick={() => handleSelectTab('search')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'search' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <Search className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                    <div>
                      <div className="font-medium text-emerald-400">Pesquisa Geral</div>
                      <div className="text-[10px] text-slate-400">Busca rápida centralizada</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* 4. ESTOQUE (Estoque & Movimentações) */}
            <div className="relative">
              <button
                id="menu-estoque-btn"
                onClick={() => setOpenDropdown(openDropdown === 'estoque' ? null : 'estoque')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                  isTabActiveInGroup(['stock', 'movements'])
                    ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <Package className="h-3.5 w-3.5" />
                <span>Estoque</span>
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-slate-300 font-bold">
                  {stockCount}
                </span>
                <ChevronDown className={`h-3 w-3 text-slate-400 transition-transform ${openDropdown === 'estoque' ? 'rotate-180' : ''}`} />
              </button>

              {openDropdown === 'estoque' && (
                <div className="absolute left-0 mt-1.5 w-52 bg-slate-900 rounded-xl border border-slate-800 shadow-xl py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <button
                    onClick={() => handleSelectTab('stock')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'stock' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <Package className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-medium">Catálogo de Estoque</div>
                      <div className="text-[10px] text-slate-400">Filtros combinados & detalhes</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('movements')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'movements' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                    <div>
                      <div className="font-medium">Movimentações</div>
                      <div className="text-[10px] text-slate-400">Entradas, saídas e rastreabilidade</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* 5. FISCAL (NF-e, Tributação, Motor Fiscal, Certificado Digital) */}
            <div className="relative">
              <button
                id="menu-fiscal-btn"
                onClick={() => setOpenDropdown(openDropdown === 'fiscal' ? null : 'fiscal')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                  isTabActiveInGroup(['nfe_manager', 'xml_nfe', 'fiscal_rules', 'simulator', 'tax_guide'])
                    ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <Scale className="h-3.5 w-3.5 text-emerald-400" />
                <span>Fiscal</span>
                <ChevronDown className={`h-3 w-3 text-slate-400 transition-transform ${openDropdown === 'fiscal' ? 'rotate-180' : ''}`} />
              </button>

              {openDropdown === 'fiscal' && (
                <div className="absolute left-0 mt-1.5 w-60 bg-slate-900 rounded-xl border border-slate-800 shadow-xl py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <button
                    onClick={() => handleSelectTab('nfe_manager')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'nfe_manager' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <Receipt className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-medium">Gestão NF-e</div>
                      <div className="text-[10px] text-slate-400">Notas de entrada e saída</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('xml_nfe')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'xml_nfe' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <FileCode className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                    <div>
                      <div className="font-medium">Importar XML NF-e</div>
                      <div className="text-[10px] text-slate-400">Entrada automática no estoque</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('fiscal_rules')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'fiscal_rules' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <Scale className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <div>
                      <div className="font-medium">Tributação & Regras</div>
                      <div className="text-[10px] text-slate-400">ICMS, ST, DIFAL, CBS e IBS</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('simulator')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'simulator' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <Calculator className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                    <div>
                      <div className="font-medium">Motor Fiscal (Simulador)</div>
                      <div className="text-[10px] text-slate-400">Cálculo de alíquotas e margens</div>
                    </div>
                  </button>

                  {onOpenCertModal && (
                    <button
                      onClick={() => {
                        setOpenDropdown(null);
                        onOpenCertModal();
                      }}
                      className="w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer text-slate-200 border-t border-slate-800"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      <div>
                        <div className="font-medium">Certificado Digital A1</div>
                        <div className="text-[10px] text-slate-400">Emissão e ambiente SEFAZ</div>
                      </div>
                    </button>
                  )}

                  <button
                    onClick={() => handleSelectTab('tax_guide')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'tax_guide' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-400'
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <div>
                      <div className="font-medium">Guia da Reforma</div>
                      <div className="text-[10px] text-slate-500">Regras e EC 132/23</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* 6. GESTÃO (Relatórios & Precificação) */}
            <div className="relative">
              <button
                id="menu-gestao-btn"
                onClick={() => setOpenDropdown(openDropdown === 'gestao' ? null : 'gestao')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                  isTabActiveInGroup(['reports'])
                    ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5 text-emerald-400" />
                <span>Gestão</span>
                <ChevronDown className={`h-3 w-3 text-slate-400 transition-transform ${openDropdown === 'gestao' ? 'rotate-180' : ''}`} />
              </button>

              {openDropdown === 'gestao' && (
                <div className="absolute left-0 mt-1.5 w-52 bg-slate-900 rounded-xl border border-slate-800 shadow-xl py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <button
                    onClick={() => handleSelectTab('reports')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'reports' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <BarChart3 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-medium">Relatórios Gerenciais</div>
                      <div className="text-[10px] text-slate-400">Vendas, parados, compras</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('simulator')}
                    className="w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer text-slate-200"
                  >
                    <Calculator className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                    <div>
                      <div className="font-medium">Precificação Estratégica</div>
                      <div className="text-[10px] text-slate-400">Simulador de margem e custo</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* 7. SISTEMA (Configurações & Usuários) */}
            <div className="relative">
              <button
                id="menu-sistema-btn"
                onClick={() => setOpenDropdown(openDropdown === 'sistema' ? null : 'sistema')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                  isTabActiveInGroup(['company_settings', 'users'])
                    ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <Settings className="h-3.5 w-3.5 text-emerald-400" />
                <span>Sistema</span>
                <ChevronDown className={`h-3 w-3 text-slate-400 transition-transform ${openDropdown === 'sistema' ? 'rotate-180' : ''}`} />
              </button>

              {openDropdown === 'sistema' && (
                <div className="absolute right-0 mt-1.5 w-56 bg-slate-900 rounded-xl border border-slate-800 shadow-xl py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <button
                    onClick={() => {
                      setOpenDropdown(null);
                      if (onOpenCompanyModal) onOpenCompanyModal();
                      else handleSelectTab('company_settings');
                    }}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'company_settings' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <Settings className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-medium">Configurações da Empresa</div>
                      <div className="text-[10px] text-slate-400">UF de origem, CRT e dados fiscais</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('users')}
                    className={`w-full text-left px-3.5 py-2 flex items-center space-x-2 text-xs hover:bg-slate-800 cursor-pointer ${
                      activeTab === 'users' ? 'text-emerald-400 font-bold bg-slate-800/50' : 'text-slate-200'
                    }`}
                  >
                    <UserCheck className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                    <div>
                      <div className="font-medium">Usuários & Permissões</div>
                      <div className="text-[10px] text-slate-400">Admin, Operador e Consulta</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* Lado Direito: Certificado A1 + Perfil do Usuário + Botão Mobile */}
          <div className="flex items-center space-x-2 shrink-0">
            {onOpenCertModal && (
              <button
                id="header-cert-btn"
                onClick={onOpenCertModal}
                title="Configurar Certificado Digital A1 & SEFAZ"
                className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold cursor-pointer transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="hidden lg:inline">Certificado A1</span>
              </button>
            )}

            {currentUser && (
              <div className="flex items-center space-x-2 bg-slate-950/80 pl-2.5 pr-1.5 py-1.5 rounded-xl border border-slate-800 shrink-0">
                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.displayName || 'Usuário'}
                    className="w-6 h-6 rounded-full border border-emerald-500/40"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center text-[10px] font-bold">
                    {(currentUser.displayName || currentUser.email || 'U')[0].toUpperCase()}
                  </div>
                )}

                <div className="text-left hidden md:block">
                  <div className="text-[11px] font-semibold text-white leading-tight max-w-[110px] truncate">
                    {currentUser.displayName || currentUser.email?.split('@')[0]}
                  </div>
                  <div className="flex items-center space-x-1 text-[9px] text-emerald-400">
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    <span>{isEmailVerified ? 'Verificado' : 'Ativo'}</span>
                  </div>
                </div>

                <button
                  id="header-logout-btn"
                  onClick={logout}
                  title="Sair da conta"
                  className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800/70 transition-colors ml-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Botão Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2 rounded-xl bg-slate-800 text-slate-200 hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Menu Mobile / Gaveta */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-slate-800 py-3 grid grid-cols-2 gap-2 text-xs max-h-[80vh] overflow-y-auto animate-in slide-in-from-top-2 duration-200">
            <button
              onClick={() => handleSelectTab('dashboard')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'dashboard' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 text-emerald-400" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => handleSelectTab('sales')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'sales' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <ShoppingCart className="w-4 h-4 text-emerald-400" />
              <span>Nova Venda (PDV)</span>
            </button>

            <button
              onClick={() => {
                if (onNavigateToSalesReport) onNavigateToSalesReport();
                else handleSelectTab('reports');
                setMobileMenuOpen(false);
              }}
              className="p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium bg-slate-800/60 text-slate-300 hover:text-white"
            >
              <BarChart3 className="w-4 h-4 text-emerald-400" />
              <span>Relat. de Venda</span>
            </button>

            <button
              onClick={() => handleSelectTab('quote')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'quote' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 text-teal-400" />
              <span>Orçamentos ({quoteItemCount})</span>
            </button>

            <button
              onClick={() => handleSelectTab('stock')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'stock' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <Package className="w-4 h-4 text-emerald-400" />
              <span>Estoque ({stockCount})</span>
            </button>

            <button
              onClick={() => handleSelectTab('customers')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'customers' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <Users className="w-4 h-4 text-indigo-400" />
              <span>Clientes</span>
            </button>

            <button
              onClick={() => handleSelectTab('suppliers')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'suppliers' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <Truck className="w-4 h-4 text-amber-400" />
              <span>Fornecedores</span>
            </button>

            <button
              onClick={() => handleSelectTab('brands')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'brands' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <Tag className="w-4 h-4 text-rose-400" />
              <span>Marcas</span>
            </button>

            <button
              onClick={() => handleSelectTab('search')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'search' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <Search className="w-4 h-4 text-teal-400" />
              <span>Pesquisa</span>
            </button>

            <button
              onClick={() => handleSelectTab('nfe_manager')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'nfe_manager' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <Receipt className="w-4 h-4 text-emerald-400" />
              <span>Gestão NF-e</span>
            </button>

            <button
              onClick={() => handleSelectTab('reports')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'reports' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-emerald-400" />
              <span>Relatórios</span>
            </button>

            <button
              onClick={() => handleSelectTab('simulator')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'simulator' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <Calculator className="w-4 h-4 text-indigo-400" />
              <span>Simulador Fiscal</span>
            </button>

            <button
              onClick={() => handleSelectTab('fiscal_rules')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'fiscal_rules' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <Scale className="w-4 h-4 text-amber-400" />
              <span>Tributação & Regras</span>
            </button>

            <button
              onClick={() => handleSelectTab('company_settings')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'company_settings' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <Settings className="w-4 h-4 text-emerald-400" />
              <span>Config. Empresa</span>
            </button>

            <button
              onClick={() => handleSelectTab('users')}
              className={`p-2.5 rounded-lg flex items-center space-x-2 text-left font-medium ${
                activeTab === 'users' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300'
              }`}
            >
              <UserCheck className="w-4 h-4 text-cyan-400" />
              <span>Usuários</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
