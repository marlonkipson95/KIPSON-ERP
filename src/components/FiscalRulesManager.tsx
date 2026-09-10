import React, { useState, useMemo } from 'react';
import {
  TaxRule,
  FiscalCompany,
  NcmEntry,
  CfopEntry,
  CestEntry,
  UfTaxRateEntry,
  TaxAuditLog,
  TipoOperacaoFiscal,
  RegimeTributario,
  CRT,
} from '../types';
import { storageService } from '../services/storageService';
import { calculateTaxes } from '../utils/taxEngine';
import { formatCurrencyBRL, formatPercent } from '../utils/calculator';
import {
  ShieldAlert,
  Building2,
  Scale,
  ListFilter,
  Plus,
  Trash2,
  Edit2,
  CheckCircle,
  AlertTriangle,
  FileText,
  Search,
  RefreshCw,
  Sliders,
  History,
  Info,
  Check,
  Globe2,
  BookOpen,
  X,
  CalendarClock,
} from 'lucide-react';
import { TaxTimelineView } from './TaxTimelineView';

export const FiscalRulesManager: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<
    'rules' | 'company' | 'uf_matrix' | 'catalogs' | 'audit' | 'test' | 'timeline'
  >('rules');

  // Dados carregados do storageService
  const [company, setCompany] = useState<FiscalCompany>(() => storageService.loadCompanyConfig());
  const [rules, setRules] = useState<TaxRule[]>(() => storageService.loadTaxRules());
  const [ufRates, setUfRates] = useState<UfTaxRateEntry[]>(() => storageService.loadUfRates());
  const [ncms, setNcms] = useState<NcmEntry[]>(() => storageService.loadNcms());
  const [cfops, setCfops] = useState<CfopEntry[]>(() => storageService.loadCfops());
  const [cests, setCests] = useState<CestEntry[]>(() => storageService.loadCests());
  const [cstCsosn, setCstCsosn] = useState(() => storageService.loadCstCsosn());
  const [cClassTrib, setCClassTrib] = useState(() => storageService.loadCClassTrib());
  const [auditLogs, setAuditLogs] = useState<TaxAuditLog[]>(() => storageService.loadAuditLogs());

  // Feedback states
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const showFeedback = (msg: string) => {
    setSaveSuccessMessage(msg);
    setTimeout(() => setSaveSuccessMessage(null), 3000);
  };

  // Filtros de regras
  const [rulesSearch, setRulesSearch] = useState('');
  const [filterUfDestino, setFilterUfDestino] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'ATIVO' | 'INATIVO'>('ALL');

  const filteredRules = useMemo(() => {
    return rules.filter((r) => {
      const matchSearch =
        r.nome.toLowerCase().includes(rulesSearch.toLowerCase()) ||
        r.descricao.toLowerCase().includes(rulesSearch.toLowerCase()) ||
        r.produto.ncm.includes(rulesSearch);
      const matchUf =
        filterUfDestino === 'ALL' ||
        r.localizacao.ufDestino === filterUfDestino ||
        !r.localizacao.ufDestino;
      const matchStatus = filterStatus === 'ALL' || r.status === filterStatus;
      return matchSearch && matchUf && matchStatus;
    });
  }, [rules, rulesSearch, filterUfDestino, filterStatus]);

  // Edição / Criação de Regra
  const [editingRule, setEditingRule] = useState<TaxRule | null>(null);
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);

  // Estados de teste / auditoria rápida
  const [testNcm, setTestNcm] = useState('8471.30.12');
  const [testCfop, setTestCfop] = useState('5102');
  const [testUfOrigem, setTestUfOrigem] = useState('SP');
  const [testUfDestino, setTestUfDestino] = useState('RJ');
  const [testValor, setTestValor] = useState(1000);
  const [testConsumidorFinal, setTestConsumidorFinal] = useState(true);
  const [testContribuinte, setTestContribuinte] = useState(false);

  const testResult = useMemo(() => {
    return calculateTaxes({
      originState: testUfOrigem,
      destinationState: testUfDestino,
      ncm: testNcm,
      cfop: testCfop,
      operationType: 'VENDA',
      consumerFinal: testConsumidorFinal,
      isContribuinteIcms: testContribuinte,
      values: {
        valorOperacao: testValor,
      },
    });
  }, [
    testUfOrigem,
    testUfDestino,
    testNcm,
    testCfop,
    testValor,
    testConsumidorFinal,
    testContribuinte,
    rules,
    ufRates,
  ]);

  // Salvar Empresa
  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    storageService.saveCompanyConfig(company);
    showFeedback('Configurações da empresa emissora salvas com sucesso!');
  };

  // Salvar Regra
  const handleSaveRule = (rule: TaxRule) => {
    let updatedRules: TaxRule[];
    const exists = rules.some((r) => r.id === rule.id);
    if (exists) {
      updatedRules = rules.map((r) => (r.id === rule.id ? rule : r));
    } else {
      updatedRules = [rule, ...rules];
    }
    setRules(updatedRules);
    storageService.saveTaxRules(updatedRules);

    // Registra no log de auditoria
    const audit: TaxAuditLog = {
      id: `LOG-${Date.now()}`,
      dataHora: new Date().toISOString(),
      timestamp: new Date().toISOString(),
      acao: exists ? 'EDICAO' : 'CRIACAO',
      action: exists ? 'UPDATE_RULE' : 'CREATE_RULE',
      regraId: rule.id,
      regraNome: rule.nome,
      usuario: 'Operador Fiscal',
      user: 'Operador Fiscal',
      motivo: `Regra '${rule.nome}' (${rule.id}) ${exists ? 'atualizada' : 'cadastrada'} com prioridade ${rule.prioridade}.`,
      description: `Regra '${rule.nome}' (${rule.id}) ${exists ? 'atualizada' : 'cadastrada'} com prioridade ${rule.prioridade}.`,
      fonte: rule.fonte,
      vigencia: rule.vigencia.validFrom,
    };
    storageService.saveAuditLog(audit);
    setAuditLogs(storageService.loadAuditLogs());

    setIsRuleModalOpen(false);
    setEditingRule(null);
    showFeedback('Regra tributária salva com sucesso!');
  };

  const handleDeleteRule = (ruleId: string) => {
    if (window.confirm('Tem certeza de que deseja remover esta regra tributária?')) {
      const updated = rules.filter((r) => r.id !== ruleId);
      setRules(updated);
      storageService.saveTaxRules(updated);

      const audit: TaxAuditLog = {
        id: `LOG-${Date.now()}`,
        dataHora: new Date().toISOString(),
        timestamp: new Date().toISOString(),
        acao: 'INATIVACAO',
        action: 'DELETE_RULE',
        regraId: ruleId,
        regraNome: ruleId,
        usuario: 'Operador Fiscal',
        user: 'Operador Fiscal',
        motivo: `Regra tributária ${ruleId} excluída.`,
        description: `Regra tributária ${ruleId} excluída.`,
        fonte: 'USUARIO',
        vigencia: new Date().toISOString().slice(0, 10),
      };
      storageService.saveAuditLog(audit);
      setAuditLogs(storageService.loadAuditLogs());
      showFeedback('Regra tributária excluída.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header com indicador e abas do motor */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5">
              <div className="h-10 w-10 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <Scale className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                  <span>Central de Regras Fiscais & Conformidade</span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
                    EC 132/23 & CONFAZ
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Motor unificado de regras fiscais (ICMS, ST, DIFAL, FCP, IPI, PIS, COFINS, CBS, IBS, IS) com priorização estrita de 1 a 7 e vigências.
                </p>
              </div>
            </div>
          </div>

          {saveSuccessMessage && (
            <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-xs font-semibold animate-fade-in">
              <Check className="h-4 w-4" />
              <span>{saveSuccessMessage}</span>
            </div>
          )}
        </div>

        {/* Sub-navegação do Gerenciador */}
        <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={() => setActiveSubTab('rules')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'rules'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <ListFilter className="h-4 w-4" />
            <span>Regras Tributárias ({rules.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('company')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'company'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>Empresa Emissora</span>
          </button>

          <button
            onClick={() => setActiveSubTab('uf_matrix')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'uf_matrix'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <Globe2 className="h-4 w-4" />
            <span>Matriz Interestadual ({ufRates.length} rotas)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('catalogs')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'catalogs'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Catálogos Oficiais (NCM/CFOP/CEST/cClassTrib)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('test')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'test'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <Sliders className="h-4 w-4" />
            <span>Simulador & Auditoria de Apuração</span>
          </button>

          <button
            onClick={() => setActiveSubTab('audit')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'audit'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <History className="h-4 w-4" />
            <span>Logs de Auditoria ({auditLogs.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('timeline')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSubTab === 'timeline'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-950/40 text-emerald-300 border border-emerald-700/50 hover:bg-emerald-900/60'
            }`}
          >
            <CalendarClock className="h-4 w-4 text-emerald-400" />
            <span>Vigência Temporal & Tabelas CSV</span>
            <span className="text-[9px] bg-emerald-500/25 px-1 py-0.5 rounded font-mono font-bold">2026-2033</span>
          </button>
        </div>
      </div>

      {/* SUB-ABA: REGRAS TRIBUTÁRIAS */}
      {activeSubTab === 'rules' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center space-x-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Filtrar por nome, NCM ou descrição..."
                    value={rulesSearch}
                    onChange={(e) => setRulesSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden"
                  />
                </div>

                <select
                  value={filterUfDestino}
                  onChange={(e) => setFilterUfDestino(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="ALL">Todas UFs de Destino</option>
                  <option value="SP">São Paulo (SP)</option>
                  <option value="RJ">Rio de Janeiro (RJ)</option>
                  <option value="MG">Minas Gerais (MG)</option>
                  <option value="RS">Rio Grande do Sul (RS)</option>
                  <option value="PR">Paraná (PR)</option>
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as any)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="ALL">Todos os Status</option>
                  <option value="ATIVO">Somente Ativos</option>
                  <option value="INATIVO">Somente Inativos</option>
                </select>
              </div>

              <button
                onClick={() => {
                  setEditingRule({
                    id: `RULE-${Date.now().toString().slice(-4)}`,
                    nome: '',
                    descricao: '',
                    prioridade: 1,
                    status: 'ATIVO',
                    fonte: 'REGRA_CONFIGURADA',
                    operacao: { tipoOperacao: 'VENDA' },
                    produto: { ncm: '' },
                    localizacao: { ufOrigem: 'SP', ufDestino: 'SP' },
                    contribuinte: { regimeTributario: 'LUCRO_PRESUMIDO' },
                    classificacao: {},
                    vigencia: {
                      validFrom: new Date().toISOString().split('T')[0],
                    },
                    tributos: {
                      icms: { aplicavel: true, aliquotaInterna: 18.0 },
                      pis: { aplicavel: true, aliquota: 0.65 },
                      cofins: { aplicavel: true, aliquota: 3.0 },
                      cbs: { aplicavel: true, aliquota: 8.8 },
                      ibs: { aplicavel: true, aliquotaTotal: 17.7 },
                    },
                  });
                  setIsRuleModalOpen(true);
                }}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
              >
                <Plus className="h-4 w-4" />
                <span>Nova Regra Fiscal</span>
              </button>
            </div>
          </div>

          {/* Tabela de Regras */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Prioridade & Nome da Regra</th>
                    <th className="py-3 px-3">Escopo (NCM / CFOP / UF)</th>
                    <th className="py-3 px-3">Vigência</th>
                    <th className="py-3 px-3">ICMS / ST / DIFAL</th>
                    <th className="py-3 px-3">CBS / IBS (Reforma)</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRules.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold font-mono ${
                              r.prioridade === 1
                                ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                                : r.prioridade === 2
                                ? 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            P{r.prioridade}
                          </span>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">{r.nome}</div>
                            <div className="text-[11px] text-slate-500 line-clamp-1">{r.descricao}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 font-mono">
                        <div>
                          NCM: <span className="font-bold">{r.produto.ncm || 'TODOS'}</span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {r.localizacao.ufOrigem || '*'} &rarr; {r.localizacao.ufDestino || '*'}{' '}
                          {r.operacao.cfop ? `(CFOP ${r.operacao.cfop})` : ''}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-[11px]">
                        <div>De: {r.vigencia.validFrom}</div>
                        <div className="text-slate-400">Até: {r.vigencia.validTo || 'Indeterminado'}</div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="text-[11px]">
                          ICMS: {r.tributos.icms?.isento ? 'Isento' : `${r.tributos.icms?.aliquotaInterna ?? 18}%`}
                        </div>
                        {r.tributos.icmsSt?.aplicavel && (
                          <div className="text-[10px] text-amber-600 dark:text-amber-400">
                            ST MVA {r.tributos.icmsSt.mvaOriginal}%
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          CBS: {r.tributos.cbs?.aliquota ?? 8.8}% | IBS: {r.tributos.ibs?.aliquotaTotal ?? 17.7}%
                        </div>
                        {r.tributos.is?.aplicavel && (
                          <div className="text-[10px] text-rose-600 dark:text-rose-400">
                            IS: {r.tributos.is.aliquota}%
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            r.status === 'ATIVO'
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          <button
                            onClick={() => {
                              setEditingRule(r);
                              setIsRuleModalOpen(true);
                            }}
                            className="p-1 text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
                            title="Editar Regra"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteRule(r.id)}
                            className="p-1 text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
                            title="Excluir Regra"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-ABA: EMPRESA EMISSORA */}
      {activeSubTab === 'company' && (
        <form onSubmit={handleSaveCompany} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
          <div className="flex items-center space-x-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <Building2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Dados Cadastrais da Empresa Emissora</h3>
              <p className="text-xs text-slate-500">Determina o regime tributário padrão, estado de origem e CRT para enquadramento automático.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Razão Social</label>
              <input
                type="text"
                value={company.razaoSocial}
                onChange={(e) => setCompany({ ...company, razaoSocial: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Nome Fantasia</label>
              <input
                type="text"
                value={company.nomeFantasia}
                onChange={(e) => setCompany({ ...company, nomeFantasia: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">CNPJ</label>
              <input
                type="text"
                value={company.cnpj}
                onChange={(e) => setCompany({ ...company, cnpj: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Inscrição Estadual (IE)</label>
              <input
                type="text"
                value={company.ie}
                onChange={(e) => setCompany({ ...company, ie: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">UF da Empresa (Origem Padrão)</label>
              <select
                value={company.uf}
                onChange={(e) => setCompany({ ...company, uf: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {[
                  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
                  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
                  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
                ].map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Regime Tributário</label>
              <select
                value={company.regimeTributario}
                onChange={(e) => setCompany({ ...company, regimeTributario: e.target.value as RegimeTributario })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="SIMPLES_NACIONAL">Simples Nacional (ME/EPP)</option>
                <option value="SIMPLES_EXCESSO">Simples Nacional - Excesso de Sublimite</option>
                <option value="LUCRO_PRESUMIDO">Lucro Presumido</option>
                <option value="LUCRO_REAL">Lucro Real (Não-cumulativo)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs flex items-center space-x-1.5"
            >
              <Check className="h-4 w-4" />
              <span>Salvar Parâmetros da Empresa</span>
            </button>
          </div>
        </form>
      )}

      {/* SUB-ABA: MATRIZ INTERESTADUAL (UF X UF) */}
      {activeSubTab === 'uf_matrix' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Matriz Oficial de Alíquotas Interestaduais & FCP</h3>
              <p className="text-xs text-slate-500">Mapeamento oficial CONFAZ para resolução de alíquotas internas e interestaduais (Prioridade 5).</p>
            </div>
            <span className="px-2.5 py-1 rounded text-xs bg-slate-100 dark:bg-slate-800 font-mono text-slate-600 dark:text-slate-300">
              {ufRates.length} rotas cadastradas
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-semibold uppercase">
                <tr>
                  <th className="py-2.5 px-3">Origem &rarr; Destino</th>
                  <th className="py-2.5 px-3 text-center">Alíquota Interna Destino</th>
                  <th className="py-2.5 px-3 text-center">Alíquota Interestadual</th>
                  <th className="py-2.5 px-3 text-center">FCP Padrão</th>
                  <th className="py-2.5 px-3">Amparo Legal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                {ufRates.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-2 px-3 font-bold text-slate-900 dark:text-white">
                      {u.ufOrigem} &rarr; {u.ufDestino}
                    </td>
                    <td className="py-2 px-3 text-center">{u.aliquotaInterna}%</td>
                    <td className="py-2 px-3 text-center text-emerald-600 dark:text-emerald-400 font-bold">
                      {u.aliquotaInterestadual}%
                    </td>
                    <td className="py-2 px-3 text-center">{u.fcpPadrao ? `${u.fcpPadrao}%` : '0%'}</td>
                    <td className="py-2 px-3 font-sans text-[11px] text-slate-500">{u.observacoes || 'Regra Padrão'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-ABA: CATÁLOGOS OFICIAIS */}
      {activeSubTab === 'catalogs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-2 flex items-center justify-between">
              <span>Classificações Tributárias Reforma (cClassTrib)</span>
              <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 px-1.5 py-0.5 rounded">
                EC 132/23
              </span>
            </h4>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {cClassTrib.map((c) => (
                <div key={c.codigo} className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 text-xs bg-slate-50/50 dark:bg-slate-800/40">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{c.codigo}</span>
                    <span className="text-[10px] font-semibold text-slate-500">Redução: {c.percentualReducao}%</span>
                  </div>
                  <div className="text-slate-800 dark:text-slate-200 mt-0.5">{c.descricao}</div>
                  <div className="text-[10px] text-slate-400 mt-1">Tratamento: {c.tipoTratamento}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-2 flex items-center justify-between">
              <span>CFOPs Homologados ({cfops.length})</span>
              <span className="text-[10px] text-slate-400">Entradas & Saídas</span>
            </h4>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {cfops.map((cf) => (
                <div key={cf.codigo} className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 text-xs bg-slate-50/50 dark:bg-slate-800/40">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-900 dark:text-white">CFOP {cf.codigo}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${cf.tipo === 'SAIDA' ? 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'}`}>
                      {cf.tipo} • {cf.abrangencia}
                    </span>
                  </div>
                  <div className="text-slate-700 dark:text-slate-300 mt-0.5">{cf.descricao}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-ABA: SIMULADOR & AUDITORIA DE APURAÇÃO */}
      {activeSubTab === 'test' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Parâmetros do teste */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Parâmetros de Teste Fiscal</h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">NCM do Item</label>
              <input
                type="text"
                value={testNcm}
                onChange={(e) => setTestNcm(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Origem</label>
                <select
                  value={testUfOrigem}
                  onChange={(e) => setTestUfOrigem(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  {['SP', 'RJ', 'MG', 'RS', 'PR', 'SC', 'BA'].map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Destino</label>
                <select
                  value={testUfDestino}
                  onChange={(e) => setTestUfDestino(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  {['SP', 'RJ', 'MG', 'RS', 'PR', 'SC', 'BA'].map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">CFOP</label>
              <input
                type="text"
                value={testCfop}
                onChange={(e) => setTestCfop(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Valor da Operação (R$)</label>
              <input
                type="number"
                value={testValor}
                onChange={(e) => setTestValor(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={testConsumidorFinal}
                  onChange={(e) => setTestConsumidorFinal(e.target.checked)}
                  className="rounded text-emerald-600"
                />
                <span>Consumidor Final (DIFAL)</span>
              </label>

              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={testContribuinte}
                  onChange={(e) => setTestContribuinte(e.target.checked)}
                  className="rounded text-emerald-600"
                />
                <span>Contribuinte do ICMS</span>
              </label>
            </div>
          </div>

          {/* Resultado e Memória de Cálculo Passo a Passo */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 p-5 shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-bold ${testResult.status === 'REGRA_ENCONTRADA' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-950 text-amber-300 border border-amber-800'}`}>
                    {testResult.status}
                  </span>
                  <span className="text-xs text-slate-400">
                    Fonte: <strong>{testResult.source}</strong> (Prioridade {testResult.priorityApplied})
                  </span>
                </div>
                <div className="text-sm font-mono font-bold text-emerald-400">
                  Carga Total: {formatCurrencyBRL(testResult.totalTributos)} ({testResult.cargaEfetivaPct}%)
                </div>
              </div>

              {/* Grid dos tributos apurados */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700">
                  <div className="text-slate-400 text-[10px]">ICMS Próprio</div>
                  <div className="font-bold text-white mt-0.5">{formatCurrencyBRL(testResult.icms.valor)} ({testResult.icms.aliquota ?? 0}%)</div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700">
                  <div className="text-slate-400 text-[10px]">ICMS-ST</div>
                  <div className="font-bold text-white mt-0.5">{formatCurrencyBRL(testResult.icmsSt.valor)}</div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700">
                  <div className="text-slate-400 text-[10px]">DIFAL + FCP</div>
                  <div className="font-bold text-white mt-0.5">{formatCurrencyBRL(testResult.difal.valor + (testResult.difal.fcpValor || 0))}</div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700">
                  <div className="text-slate-400 text-[10px]">PIS + COFINS</div>
                  <div className="font-bold text-white mt-0.5">{formatCurrencyBRL(testResult.pis.valor + testResult.cofins.valor)}</div>
                </div>

                <div className="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-800/60 text-emerald-300">
                  <div className="text-emerald-400 text-[10px]">CBS (Federal)</div>
                  <div className="font-bold mt-0.5">{formatCurrencyBRL(testResult.cbs.valor)} ({testResult.cbs.aliquota}%)</div>
                </div>

                <div className="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-800/60 text-emerald-300">
                  <div className="text-emerald-400 text-[10px]">IBS (Subnacional)</div>
                  <div className="font-bold mt-0.5">{formatCurrencyBRL(testResult.ibs.valor)} ({testResult.ibs.aliquota}%)</div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700">
                  <div className="text-slate-400 text-[10px]">IPI</div>
                  <div className="font-bold text-white mt-0.5">{formatCurrencyBRL(testResult.ipi.valor)} ({testResult.ipi.aliquota ?? 0}%)</div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700">
                  <div className="text-slate-400 text-[10px]">Imposto Seletivo</div>
                  <div className="font-bold text-white mt-0.5">{formatCurrencyBRL(testResult.is.valor)}</div>
                </div>
              </div>
            </div>

            {/* Trilha de Auditoria Explicativa Passo a Passo */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center space-x-1.5">
                <FileText className="h-4 w-4 text-emerald-600" />
                <span>Memória de Auditoria & Fundamentação Passo a Passo</span>
              </h4>

              <div className="space-y-2">
                {testResult.explanationSteps.map((step, idx) => (
                  <div key={idx} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs">
                    <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                      <span>{step.title}</span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400">{step.valueStr}</span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-400 mt-1">{step.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-ABA: LOGS DE AUDITORIA */}
      {activeSubTab === 'audit' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
            <History className="h-4 w-4 text-emerald-600" />
            <span>Trilha de Auditoria Fiscal Imutável</span>
          </h3>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-start justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">{log.description}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Usuário: {log.user} • Ação: {log.action} {log.ruleId ? `• Regra: ${log.ruleId}` : ''}
                  </div>
                </div>
                <div className="text-[10px] font-mono text-slate-400 shrink-0">
                  {new Date(log.timestamp).toLocaleString('pt-BR')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-ABA: VIGÊNCIA TEMPORAL & TABELAS CSV */}
      {activeSubTab === 'timeline' && (
        <div className="space-y-4">
          <TaxTimelineView />
        </div>
      )}

      {/* Modal de Criação / Edição de Regra Fiscal */}
      {isRuleModalOpen && editingRule && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsRuleModalOpen(false);
              setEditingRule(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 shrink-0">
              <div className="flex items-center space-x-2">
                <Scale className="w-5 h-5 text-emerald-500" />
                <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                  {rules.some((r) => r.id === editingRule.id)
                    ? `Editar Regra Fiscal (${editingRule.id})`
                    : 'Nova Regra Fiscal'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsRuleModalOpen(false);
                  setEditingRule(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveRule(editingRule);
              }}
              className="p-6 space-y-4 text-xs overflow-y-auto flex-1"
            >
              {/* Identificação */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nome da Regra *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingRule.nome}
                    onChange={(e) =>
                      setEditingRule({ ...editingRule, nome: e.target.value })
                    }
                    placeholder="Ex: Venda Interna Tributada Integralmente"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Prioridade (1-7) *
                  </label>
                  <select
                    value={editingRule.prioridade}
                    onChange={(e) =>
                      setEditingRule({
                        ...editingRule,
                        prioridade: parseInt(e.target.value) || 1,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  >
                    <option value={1}>P1 - SKU Específico</option>
                    <option value={2}>P2 - NCM + UF Destino</option>
                    <option value={3}>P3 - NCM + Operação</option>
                    <option value={4}>P4 - NCM Geral</option>
                    <option value={5}>P5 - Rota Interestadual</option>
                    <option value={6}>P6 - Regime Tributário</option>
                    <option value={7}>P7 - Regra Geral Base</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Descrição / Fundamentação Legal
                </label>
                <input
                  type="text"
                  value={editingRule.descricao}
                  onChange={(e) =>
                    setEditingRule({ ...editingRule, descricao: e.target.value })
                  }
                  placeholder="Ex: Artigo 52 do RICMS/SP c/c EC 132/2023"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              {/* Escopo (NCM, CFOP, Rotas) */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-3">
                <span className="font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] tracking-wider">
                  Escopo de Aplicação
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1">
                      NCM (ou vazio para todos)
                    </label>
                    <input
                      type="text"
                      value={editingRule.produto.ncm}
                      onChange={(e) =>
                        setEditingRule({
                          ...editingRule,
                          produto: { ...editingRule.produto, ncm: e.target.value },
                        })
                      }
                      placeholder="Ex: 8471.30.12"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1">
                      CFOP (opcional)
                    </label>
                    <input
                      type="text"
                      value={editingRule.operacao.cfop || ''}
                      onChange={(e) =>
                        setEditingRule({
                          ...editingRule,
                          operacao: { ...editingRule.operacao, cfop: e.target.value },
                        })
                      }
                      placeholder="Ex: 5102"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1">
                      UF Origem
                    </label>
                    <input
                      type="text"
                      maxLength={2}
                      value={editingRule.localizacao.ufOrigem || ''}
                      onChange={(e) =>
                        setEditingRule({
                          ...editingRule,
                          localizacao: {
                            ...editingRule.localizacao,
                            ufOrigem: e.target.value.toUpperCase(),
                          },
                        })
                      }
                      placeholder="SP"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 uppercase font-mono text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1">
                      UF Destino
                    </label>
                    <input
                      type="text"
                      maxLength={2}
                      value={editingRule.localizacao.ufDestino || ''}
                      onChange={(e) =>
                        setEditingRule({
                          ...editingRule,
                          localizacao: {
                            ...editingRule.localizacao,
                            ufDestino: e.target.value.toUpperCase(),
                          },
                        })
                      }
                      placeholder="RJ ou vazio"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 uppercase font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Alíquotas Tributárias */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-3">
                <span className="font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] tracking-wider">
                  Alíquotas dos Tributos
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1">
                      ICMS Interno (%)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={editingRule.tributos.icms?.aliquotaInterna ?? 18}
                      onChange={(e) =>
                        setEditingRule({
                          ...editingRule,
                          tributos: {
                            ...editingRule.tributos,
                            icms: {
                              ...editingRule.tributos.icms,
                              aplicavel: true,
                              aliquotaInterna: parseFloat(e.target.value) || 0,
                            },
                          },
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-emerald-600 dark:text-emerald-400 font-semibold mb-1">
                      CBS (%) - Federal
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={editingRule.tributos.cbs?.aliquota ?? 8.8}
                      onChange={(e) =>
                        setEditingRule({
                          ...editingRule,
                          tributos: {
                            ...editingRule.tributos,
                            cbs: {
                              aplicavel: true,
                              aliquota: parseFloat(e.target.value) || 0,
                            },
                          },
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-800 font-mono text-slate-900 dark:text-white font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-emerald-600 dark:text-emerald-400 font-semibold mb-1">
                      IBS Total (%) - Subnac.
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={editingRule.tributos.ibs?.aliquotaTotal ?? 17.7}
                      onChange={(e) =>
                        setEditingRule({
                          ...editingRule,
                          tributos: {
                            ...editingRule.tributos,
                            ibs: {
                              aplicavel: true,
                              aliquotaTotal: parseFloat(e.target.value) || 0,
                            },
                          },
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-800 font-mono text-slate-900 dark:text-white font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1">
                      PIS + COFINS (%)
                    </label>
                    <div className="flex space-x-1">
                      <input
                        type="number"
                        step="0.01"
                        value={editingRule.tributos.pis?.aliquota ?? 0.65}
                        onChange={(e) =>
                          setEditingRule({
                            ...editingRule,
                            tributos: {
                              ...editingRule.tributos,
                              pis: {
                                aplicavel: true,
                                aliquota: parseFloat(e.target.value) || 0,
                              },
                            },
                          })
                        }
                        title="Alíquota PIS"
                        className="w-1/2 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[11px] text-slate-900 dark:text-white"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={editingRule.tributos.cofins?.aliquota ?? 3.0}
                        onChange={(e) =>
                          setEditingRule({
                            ...editingRule,
                            tributos: {
                              ...editingRule.tributos,
                              cofins: {
                                aplicavel: true,
                                aliquota: parseFloat(e.target.value) || 0,
                              },
                            },
                          })
                        }
                        title="Alíquota COFINS"
                        className="w-1/2 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[11px] text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Status e Vigência */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status da Regra
                  </label>
                  <select
                    value={editingRule.status}
                    onChange={(e) =>
                      setEditingRule({
                        ...editingRule,
                        status: e.target.value as 'ATIVO' | 'INATIVO',
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  >
                    <option value="ATIVO">Ativo</option>
                    <option value="INATIVO">Inativo</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Vigência De *
                  </label>
                  <input
                    type="date"
                    required
                    value={editingRule.vigencia.validFrom}
                    onChange={(e) =>
                      setEditingRule({
                        ...editingRule,
                        vigencia: {
                          ...editingRule.vigencia,
                          validFrom: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Vigência Até (opcional)
                  </label>
                  <input
                    type="date"
                    value={editingRule.vigencia.validTo || ''}
                    onChange={(e) =>
                      setEditingRule({
                        ...editingRule,
                        vigencia: {
                          ...editingRule.vigencia,
                          validTo: e.target.value || undefined,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsRuleModalOpen(false);
                    setEditingRule(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-200 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs cursor-pointer"
                >
                  Salvar Regra Fiscal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
