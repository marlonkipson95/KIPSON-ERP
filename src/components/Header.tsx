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
  Sparkles,
  CalendarClock,
  Database,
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
  | 'tax_timeline'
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
    <header className="bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-white sticky top-0 z-40 shadow-lg shadow-black/20">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2 sm:gap-4">
          
          {/* Logo & Identidade Oficial KIPSON ERP 1.0 */}
          <div
            className="flex items-center gap-2.5 sm:gap-3 cursor-pointer select-none group shrink-0"
            onClick={() => handleSelectTab('dashboard')}
          >
            {/* Ícone estilizado com gradiente e anel sutil */}
            <div className="relative h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-400 p-[1px] shadow-md shadow-emerald-950/50 flex items-center justify-center group-hover:scale-105 transition-all duration-200">
              <div className="h-full w-full bg-slate-950/40 rounded-[11px] flex items-center justify-center backdrop-blur-xs">
                <Building2 className="h-5 w-5 text-emerald-300 group-hover:text-white transition-colors" />
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-slate-900" />
            </div>

            {/* Nome do sistema e tagline alinhados */}
            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-1.5 leading-none">
                <span className="text-base sm:text-lg font-black tracking-wider text-white">
                  KIPSON
                </span>
                <span className="text-base sm:text-lg font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                  ERP
                </span>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 whitespace-nowrap ml-0.5">
                  1.0
                </span>
              </div>
              <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 tracking-tight mt-1 whitespace-nowrap">
                Gestão Comercial & Fiscal Inteligente
              </span>
            </div>
          </div>

          {/* Menu Desktop com Grupos Expansíveis / Colapsáveis */}
          <nav
            ref={menuRef}
            className="hidden lg:flex items-center gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800/90 text-xs backdrop-blur-md shadow-inner"
          >
            {/* 1. PRINCIPAL (Dashboard) */}
            <button
              id="menu-dashboard-btn"
              onClick={() => handleSelectTab('dashboard')}
              className={`flex items-center gap-1.5 h-8 px-2.5 xl:px-3 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'dashboard'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <LayoutDashboard className={`h-3.5 w-3.5 ${activeTab === 'dashboard' ? 'text-white' : 'text-emerald-400'}`} />
              <span>Dashboard</span>
            </button>

            {/* 2. COMERCIAL (Vendas & Orçamentos) */}
            <div className="relative">
              <button
                id="menu-comercial-btn"
                onClick={() => setOpenDropdown(openDropdown === 'comercial' ? null : 'comercial')}
                className={`flex items-center gap-1.5 h-8 px-2.5 xl:px-3 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isTabActiveInGroup(['sales', 'quote'])
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <ShoppingCart className={`h-3.5 w-3.5 ${isTabActiveInGroup(['sales', 'quote']) ? 'text-white' : 'text-emerald-400'}`} />
                <span>Comercial</span>
                {quoteItemCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-400 text-slate-950 font-bold">
                    {quoteItemCount}
                  </span>
                )}
                <ChevronDown
                  className={`h-3 w-3 text-slate-400 transition-transform duration-150 ${
                    openDropdown === 'comercial' ? 'rotate-180 text-white' : ''
                  }`}
                />
              </button>

              {openDropdown === 'comercial' && (
                <div className="absolute left-0 mt-2 w-60 bg-slate-900/95 backdrop-blur-xl rounded-2xl border border-slate-800 shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <button
                    onClick={() => handleSelectTab('sales')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer ${
                      activeTab === 'sales'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <ShoppingCart className="h-4 w-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Vendas & PDV</div>
                      <div className="text-[10px] text-slate-400">Balcão, caixa e baixa de estoque</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('quote')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 ${
                      activeTab === 'quote'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <FileSpreadsheet className="h-4 w-4 text-teal-400 shrink-0" />
                    <div className="flex-1">
                      <div className="font-semibold text-slate-100 flex items-center justify-between">
                        <span>Orçamentos</span>
                        {quoteItemCount > 0 && (
                          <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-bold">
                            {quoteItemCount}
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
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 ${
                      activeTab === 'reports'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <BarChart3 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Relatórios de Venda</div>
                      <div className="text-[10px] text-slate-400">Faturamento, lucro e margens</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* 3. CADASTRO */}
            <div className="relative">
              <button
                id="menu-cadastro-btn"
                onClick={() => setOpenDropdown(openDropdown === 'cadastro' ? null : 'cadastro')}
                className={`flex items-center gap-1.5 h-8 px-2.5 xl:px-3 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isTabActiveInGroup(['customers', 'suppliers', 'groups', 'brands', 'search'])
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <Users className={`h-3.5 w-3.5 ${isTabActiveInGroup(['customers', 'suppliers', 'groups', 'brands', 'search']) ? 'text-white' : 'text-emerald-400'}`} />
                <span>Cadastro</span>
                <ChevronDown
                  className={`h-3 w-3 text-slate-400 transition-transform duration-150 ${
                    openDropdown === 'cadastro' ? 'rotate-180 text-white' : ''
                  }`}
                />
              </button>

              {openDropdown === 'cadastro' && (
                <div className="absolute left-0 mt-2 w-64 bg-slate-900/95 backdrop-blur-xl rounded-2xl border border-slate-800 shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <button
                    onClick={() => handleSelectTab('customers')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer ${
                      activeTab === 'customers'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <Users className="h-4 w-4 text-indigo-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Cadastro de Clientes</div>
                      <div className="text-[10px] text-slate-400">Pessoa Física & Jurídica dinâmico</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('suppliers')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 ${
                      activeTab === 'suppliers'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <Truck className="h-4 w-4 text-amber-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Cadastro de Fornecedores</div>
                      <div className="text-[10px] text-slate-400">Vínculos de compra e NF-e</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('groups')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 ${
                      activeTab === 'groups'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <FolderTree className="h-4 w-4 text-blue-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Grupos e Subgrupos</div>
                      <div className="text-[10px] text-slate-400">Organização das categorias</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('brands')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 ${
                      activeTab === 'brands'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <Tag className="h-4 w-4 text-rose-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Marcas</div>
                      <div className="text-[10px] text-slate-400">Entidade e fabricantes</div>
                    </div>
                  </button>

                  <div className="border-t border-slate-800 my-1"></div>

                  <button
                    onClick={() => handleSelectTab('search')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer ${
                      activeTab === 'search'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <Search className="h-4 w-4 text-teal-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-emerald-400">Pesquisa Geral</div>
                      <div className="text-[10px] text-slate-400">Busca rápida centralizada</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* 4. ESTOQUE */}
            <div className="relative">
              <button
                id="menu-estoque-btn"
                onClick={() => setOpenDropdown(openDropdown === 'estoque' ? null : 'estoque')}
                className={`flex items-center gap-1.5 h-8 px-2.5 xl:px-3 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isTabActiveInGroup(['stock', 'movements'])
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <Package className={`h-3.5 w-3.5 ${isTabActiveInGroup(['stock', 'movements']) ? 'text-white' : 'text-emerald-400'}`} />
                <span>Estoque</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-slate-300 font-bold">
                  {stockCount}
                </span>
                <ChevronDown
                  className={`h-3 w-3 text-slate-400 transition-transform duration-150 ${
                    openDropdown === 'estoque' ? 'rotate-180 text-white' : ''
                  }`}
                />
              </button>

              {openDropdown === 'estoque' && (
                <div className="absolute left-0 mt-2 w-60 bg-slate-900/95 backdrop-blur-xl rounded-2xl border border-slate-800 shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <button
                    onClick={() => handleSelectTab('stock')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer ${
                      activeTab === 'stock'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <Package className="h-4 w-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Catálogo de Estoque</div>
                      <div className="text-[10px] text-slate-400">Filtros combinados & detalhes</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('movements')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 ${
                      activeTab === 'movements'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <ArrowLeftRight className="h-4 w-4 text-cyan-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Movimentações</div>
                      <div className="text-[10px] text-slate-400">Entradas, saídas e rastreabilidade</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* 5. FISCAL */}
            <div className="relative">
              <button
                id="menu-fiscal-btn"
                onClick={() => setOpenDropdown(openDropdown === 'fiscal' ? null : 'fiscal')}
                className={`flex items-center gap-1.5 h-8 px-2.5 xl:px-3 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isTabActiveInGroup(['nfe_manager', 'xml_nfe', 'fiscal_rules', 'simulator', 'tax_guide', 'tax_timeline'])
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <Scale className={`h-3.5 w-3.5 ${isTabActiveInGroup(['nfe_manager', 'xml_nfe', 'fiscal_rules', 'simulator', 'tax_guide', 'tax_timeline']) ? 'text-white' : 'text-emerald-400'}`} />
                <span>Fiscal</span>
                <ChevronDown
                  className={`h-3 w-3 text-slate-400 transition-transform duration-150 ${
                    openDropdown === 'fiscal' ? 'rotate-180 text-white' : ''
                  }`}
                />
              </button>

              {openDropdown === 'fiscal' && (
                <div className="absolute left-0 mt-2 w-64 bg-slate-900/95 backdrop-blur-xl rounded-2xl border border-slate-800 shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <button
                    onClick={() => handleSelectTab('tax_timeline')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer ${
                      activeTab === 'tax_timeline'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <CalendarClock className="h-4 w-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                        <span>Vigência & Linha do Tempo</span>
                        <span className="text-[9px] bg-emerald-500/25 text-emerald-300 px-1 py-0.5 rounded font-mono font-bold">2026-2033</span>
                      </div>
                      <div className="text-[10px] text-slate-400">O que vigora hoje, futuro & tabelas CSV</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('nfe_manager')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 ${
                      activeTab === 'nfe_manager'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <Receipt className="h-4 w-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Gestão NF-e</div>
                      <div className="text-[10px] text-slate-400">Notas de entrada e saída</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('xml_nfe')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 ${
                      activeTab === 'xml_nfe'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <FileCode className="h-4 w-4 text-teal-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Importar XML NF-e</div>
                      <div className="text-[10px] text-slate-400">Entrada automática no estoque</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('fiscal_rules')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 ${
                      activeTab === 'fiscal_rules'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <Scale className="h-4 w-4 text-amber-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Tributação & Regras</div>
                      <div className="text-[10px] text-slate-400">ICMS, ST, DIFAL, CBS e IBS</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('simulator')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 ${
                      activeTab === 'simulator'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <Calculator className="h-4 w-4 text-indigo-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Motor Fiscal (Simulador)</div>
                      <div className="text-[10px] text-slate-400">Cálculo de alíquotas e margens</div>
                    </div>
                  </button>

                  {onOpenCertModal && (
                    <button
                      onClick={() => {
                        setOpenDropdown(null);
                        onOpenCertModal();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 text-slate-200 hover:bg-slate-800/80 border-t border-slate-800"
                    >
                      <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                      <div>
                        <div className="font-semibold text-slate-100">Certificado Digital A1</div>
                        <div className="text-[10px] text-slate-400">Emissão e ambiente SEFAZ</div>
                      </div>
                    </button>
                  )}

                  <button
                    onClick={() => handleSelectTab('tax_guide')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 ${
                      activeTab === 'tax_guide'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-400 hover:bg-slate-800/80'
                    }`}
                  >
                    <BookOpen className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-300">Guia da Reforma</div>
                      <div className="text-[10px] text-slate-500">Regras e EC 132/23</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* 6. GESTÃO */}
            <div className="relative">
              <button
                id="menu-gestao-btn"
                onClick={() => setOpenDropdown(openDropdown === 'gestao' ? null : 'gestao')}
                className={`flex items-center gap-1.5 h-8 px-2.5 xl:px-3 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isTabActiveInGroup(['reports'])
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <BarChart3 className={`h-3.5 w-3.5 ${isTabActiveInGroup(['reports']) ? 'text-white' : 'text-emerald-400'}`} />
                <span>Gestão</span>
                <ChevronDown
                  className={`h-3 w-3 text-slate-400 transition-transform duration-150 ${
                    openDropdown === 'gestao' ? 'rotate-180 text-white' : ''
                  }`}
                />
              </button>

              {openDropdown === 'gestao' && (
                <div className="absolute left-0 mt-2 w-60 bg-slate-900/95 backdrop-blur-xl rounded-2xl border border-slate-800 shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <button
                    onClick={() => handleSelectTab('reports')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer ${
                      activeTab === 'reports'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <BarChart3 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Relatórios Gerenciais</div>
                      <div className="text-[10px] text-slate-400">Vendas, parados, compras</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('simulator')}
                    className="w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 text-slate-200 hover:bg-slate-800/80"
                  >
                    <Calculator className="h-4 w-4 text-teal-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Precificação Estratégica</div>
                      <div className="text-[10px] text-slate-400">Simulador de margem e custo</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* 7. SISTEMA */}
            <div className="relative">
              <button
                id="menu-sistema-btn"
                onClick={() => setOpenDropdown(openDropdown === 'sistema' ? null : 'sistema')}
                className={`flex items-center gap-1.5 h-8 px-2.5 xl:px-3 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isTabActiveInGroup(['company_settings', 'users'])
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <Settings className={`h-3.5 w-3.5 ${isTabActiveInGroup(['company_settings', 'users']) ? 'text-white' : 'text-emerald-400'}`} />
                <span>Sistema</span>
                <ChevronDown
                  className={`h-3 w-3 text-slate-400 transition-transform duration-150 ${
                    openDropdown === 'sistema' ? 'rotate-180 text-white' : ''
                  }`}
                />
              </button>

              {openDropdown === 'sistema' && (
                <div className="absolute right-0 mt-2 w-64 bg-slate-900/95 backdrop-blur-xl rounded-2xl border border-slate-800 shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <button
                    onClick={() => {
                      setOpenDropdown(null);
                      if (onOpenCompanyModal) onOpenCompanyModal();
                      else handleSelectTab('company_settings');
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer ${
                      activeTab === 'company_settings'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <Settings className="h-4 w-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Configurações da Empresa</div>
                      <div className="text-[10px] text-slate-400">UF de origem, CRT e dados fiscais</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectTab('users')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors cursor-pointer mt-1 ${
                      activeTab === 'users'
                        ? 'bg-emerald-600/20 text-emerald-400 font-bold border border-emerald-500/30'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <UserCheck className="h-4 w-4 text-cyan-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-100">Usuários & Permissões</div>
                      <div className="text-[10px] text-slate-400">Admin, Operador e Consulta</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* Lado Direito: Ações rápidas + Perfil do Usuário + Botão Mobile */}
          <div className="flex items-center gap-2 shrink-0">
            {onOpenCertModal && (
              <button
                id="header-cert-btn"
                onClick={onOpenCertModal}
                title="Configurar Certificado Digital A1 & SEFAZ"
                className="hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-slate-700/80 text-xs font-semibold cursor-pointer transition-all hover:border-emerald-500/40 shadow-xs"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="hidden xl:inline">Certificado A1</span>
              </button>
            )}

            {/* Link direto para o Neon PostgreSQL Console */}
            <a
              href="https://console.neon.tech/app/projects/rough-glade-90760159?database=neondb"
              target="_blank"
              rel="noopener noreferrer"
              title="PostgreSQL Neon Console (rough-glade-90760159 • neondb)"
              className="hidden md:flex items-center gap-1.5 h-9 px-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-700/80 text-slate-200 border border-slate-700/80 hover:border-emerald-500/40 text-xs font-semibold cursor-pointer transition-all shadow-xs"
            >
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-mono text-[11px] text-emerald-300">Neon</span>
              <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1 py-0.5 rounded font-mono">neondb</span>
            </a>

            {currentUser && (
              <div className="flex items-center gap-2 bg-slate-950/70 pl-2.5 pr-1.5 h-9 rounded-xl border border-slate-800 shrink-0 shadow-inner">
                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.displayName || 'Usuário'}
                    className="w-6 h-6 rounded-full border border-emerald-500/40 object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center text-[10px] font-bold">
                    {(currentUser.displayName || currentUser.email || 'U')[0].toUpperCase()}
                  </div>
                )}

                <div className="text-left hidden sm:block">
                  <div className="text-[11px] font-semibold text-white leading-tight max-w-[100px] truncate">
                    {currentUser.displayName || currentUser.email?.split('@')[0]}
                  </div>
                  <div className="flex items-center gap-1 text-[9px] text-emerald-400">
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    <span>{isEmailVerified ? 'Verificado' : 'Ativo'}</span>
                  </div>
                </div>

                <button
                  id="header-logout-btn"
                  onClick={logout}
                  title="Sair da conta"
                  className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors ml-0.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Botão Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden h-9 w-9 flex items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer border border-slate-700/80"
              aria-label="Abrir menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Menu Mobile / Gaveta Categorizada e Moderna */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-800/90 py-4 max-h-[82vh] overflow-y-auto space-y-4 animate-in slide-in-from-top-2 duration-200 text-xs">
            
            {/* Categoria 1: Comercial & Vendas */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase px-1">
                Comercial & Vendas
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleSelectTab('dashboard')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'dashboard'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Dashboard</span>
                </button>

                <button
                  onClick={() => handleSelectTab('sales')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'sales'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <ShoppingCart className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Vendas (PDV)</span>
                </button>

                <button
                  onClick={() => handleSelectTab('quote')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'quote'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <FileSpreadsheet className="w-4 h-4 text-teal-400 shrink-0" />
                  <span className="flex-1">Orçamentos</span>
                  {quoteItemCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-400 font-bold">
                      {quoteItemCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => {
                    if (onNavigateToSalesReport) onNavigateToSalesReport();
                    else handleSelectTab('reports');
                    setMobileMenuOpen(false);
                  }}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'reports'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <BarChart3 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Relatórios Venda</span>
                </button>
              </div>
            </div>

            {/* Categoria 2: Cadastros & Catálogo */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase px-1">
                Cadastros & Produtos
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleSelectTab('customers')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'customers'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <Users className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>Clientes</span>
                </button>

                <button
                  onClick={() => handleSelectTab('suppliers')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'suppliers'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <Truck className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Fornecedores</span>
                </button>

                <button
                  onClick={() => handleSelectTab('stock')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'stock'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <Package className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="flex-1">Produtos</span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-700 text-slate-300 font-bold">
                    {stockCount}
                  </span>
                </button>

                <button
                  onClick={() => handleSelectTab('groups')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'groups'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <FolderTree className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>Grupos</span>
                </button>

                <button
                  onClick={() => handleSelectTab('brands')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'brands'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <Tag className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Marcas</span>
                </button>

                <button
                  onClick={() => handleSelectTab('search')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'search'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-emerald-300 border-slate-700/60'
                  }`}
                >
                  <Search className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>Pesquisa Geral</span>
                </button>
              </div>
            </div>

            {/* Categoria 3: Estoque & Movimentações */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase px-1">
                Estoque & Rastreabilidade
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleSelectTab('movements')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'movements'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <ArrowLeftRight className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Movimentações</span>
                </button>

                <button
                  onClick={() => handleSelectTab('reports')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'reports'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <BarChart3 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Estoque Parado</span>
                </button>
              </div>
            </div>

            {/* Categoria 4: Fiscal & Tributário */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase px-1">
                Fiscal & Tributação
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleSelectTab('tax_timeline')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all col-span-2 ${
                    activeTab === 'tax_timeline'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-emerald-950/30 hover:bg-emerald-900/40 text-emerald-300 border-emerald-800/60'
                  }`}
                >
                  <CalendarClock className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="flex items-center justify-between flex-1">
                    <span>Vigência & Reforma (2026-2033)</span>
                    <span className="text-[9px] bg-emerald-500/20 px-1.5 py-0.5 rounded font-mono font-bold">NOVO</span>
                  </div>
                </button>

                <button
                  onClick={() => handleSelectTab('nfe_manager')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'nfe_manager'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <Receipt className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Gestão NF-e</span>
                </button>

                <button
                  onClick={() => handleSelectTab('xml_nfe')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'xml_nfe'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <FileCode className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>Importar XML</span>
                </button>

                <button
                  onClick={() => handleSelectTab('fiscal_rules')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'fiscal_rules'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <Scale className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Regras Fiscais</span>
                </button>

                <button
                  onClick={() => handleSelectTab('simulator')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'simulator'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <Calculator className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>Simulador Fiscal</span>
                </button>
              </div>
            </div>

            {/* Categoria 5: Sistema & Ajustes */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase px-1">
                Sistema & Gestão
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleSelectTab('company_settings')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'company_settings'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <Settings className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Dados Empresa</span>
                </button>

                <button
                  onClick={() => handleSelectTab('users')}
                  className={`p-2.5 rounded-xl flex items-center gap-2.5 text-left font-semibold border transition-all ${
                    activeTab === 'users'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-800/50 hover:bg-slate-800 text-slate-200 border-slate-700/60'
                  }`}
                >
                  <UserCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Usuários</span>
                </button>
              </div>
            </div>

          </div>
        )}
      </div>
    </header>
  );
};
