import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Upload,
  FileSpreadsheet,
  History,
  RotateCcw,
  Eye,
  Scale,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  Info,
  Sparkles,
  HelpCircle,
  FileText,
  Search,
} from 'lucide-react';
import {
  TAX_TRANSITION_PHASES,
  getTaxRegimePhase,
  getTemporalTaxReference,
  calculateVigenciaAlerts,
  TaxPhaseId,
} from '../utils/taxTemporalEngine';
import {
  INITIAL_IBPT_METADATA,
  calculateIbptEstimate,
  checkIbptStatus,
  IbptMetadata,
  IbptTaxEntry,
} from '../utils/ibptEngine';
import {
  validateAndParseIbptCsv,
  validateAndParseNcmCsv,
  validateAndParseUfMatrixCsv,
  CsvValidationReport,
  CsvTableType,
} from '../utils/csvTaxTableImporter';
import { storageService } from '../services/storageService';
import { TaxAuditLog } from '../types';

export const TaxTimelineView: React.FC = () => {
  // Data de referência do sistema
  const [dataSimulada, setDataSimulada] = useState<string>(
    () => new Date().toISOString().split('T')[0]
  );
  const [activeTab, setActiveTab] = useState<'timeline' | 'simulator' | 'alerts' | 'csv_import'>('timeline');
  const [selectedPhaseId, setSelectedPhaseId] = useState<TaxPhaseId>('TESTE_2026');

  // Estado das tabelas e metadados
  const [ibptMetadata, setIbptMetadata] = useState<IbptMetadata>(() => storageService.loadIbptMetadata());
  const [ibptEntries, setIbptEntries] = useState<IbptTaxEntry[]>(() => storageService.loadIbptEntries());
  const [tableBackups, setTableBackups] = useState(() => storageService.loadTableBackups());
  const [taxRules] = useState(() => storageService.loadTaxRules());

  // Feedback messages
  const [feedback, setFeedback] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showFeedback = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setFeedback({ msg, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Fase para a data simulada
  const currentSimulatedPhase = useMemo(() => getTaxRegimePhase(dataSimulada), [dataSimulada]);
  const simulatedTaxRates = useMemo(
    () => getTemporalTaxReference(dataSimulada, '8471.30.12', false),
    [dataSimulada]
  );

  // Status IBPT frente à data simulada
  const ibptStatus = useMemo(() => checkIbptStatus(dataSimulada, ibptMetadata), [dataSimulada, ibptMetadata]);

  // Alertas de vigência para a data simulada
  const vigenciaAlerts = useMemo(
    () => calculateVigenciaAlerts(dataSimulada, taxRules),
    [dataSimulada, taxRules]
  );

  // Dados do simulador interativo por NCM e Valor
  const [simNcm, setSimNcm] = useState('8471.30.12');
  const [simValor, setSimValor] = useState(1000);
  const simResultado = useMemo(
    () => getTemporalTaxReference(dataSimulada, simNcm, false),
    [dataSimulada, simNcm]
  );
  const simIbpt = useMemo(
    () => calculateIbptEstimate(simNcm, simValor, false, ibptMetadata, ibptEntries),
    [simNcm, simValor, ibptMetadata, ibptEntries]
  );

  // Estados de Upload CSV
  const [selectedCsvType, setSelectedCsvType] = useState<CsvTableType>('IBPT');
  const [csvFileName, setCsvFileName] = useState('');
  const [csvReport, setCsvReport] = useState<CsvValidationReport<unknown> | null>(null);
  const [isProcessingCsv, setIsProcessingCsv] = useState(false);

  // Handler de seleção de arquivo CSV
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvFileName(file.name);
    setIsProcessingCsv(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      try {
        if (selectedCsvType === 'IBPT') {
          const report = validateAndParseIbptCsv(text, file.name);
          setCsvReport(report as unknown as CsvValidationReport<unknown>);
        } else if (selectedCsvType === 'NCM') {
          const report = validateAndParseNcmCsv(text, file.name);
          setCsvReport(report as unknown as CsvValidationReport<unknown>);
        } else if (selectedCsvType === 'UF_MATRIX') {
          const report = validateAndParseUfMatrixCsv(text, file.name);
          setCsvReport(report as unknown as CsvValidationReport<unknown>);
        }
      } catch (err) {
        showFeedback(`Erro ao ler arquivo CSV: ${err}`, 'error');
      } finally {
        setIsProcessingCsv(false);
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  // Confirmar Importação e Gravar Backup da Versão Anterior
  const handleConfirmImport = () => {
    if (!csvReport || !csvReport.success) return;

    try {
      if (selectedCsvType === 'IBPT') {
        // 1. Backup da versão atual
        storageService.saveTableBackup(
          'IBPT',
          { metadata: ibptMetadata, entries: ibptEntries },
          `Backup automático pré-atualização para versão ${csvReport.metadataExtracted?.versao || 'Nova'}`
        );

        // 2. Atualiza dados
        const ibptRep = csvReport as unknown as ReturnType<typeof validateAndParseIbptCsv>;
        if (ibptRep.metadata) {
          storageService.saveIbptMetadata(ibptRep.metadata);
          setIbptMetadata(ibptRep.metadata);
        }
        storageService.saveIbptEntries(ibptRep.parsedData);
        setIbptEntries(ibptRep.parsedData);

        // 3. Auditoria
        const audit: TaxAuditLog = {
          id: `LOG-IBPT-${Date.now()}`,
          dataHora: new Date().toISOString(),
          timestamp: new Date().toISOString(),
          acao: 'EDICAO',
          action: 'UPDATE_RULE',
          usuario: 'Administrador Fiscal',
          motivo: `Atualização da tabela IBPT via CSV '${csvFileName}' com ${ibptRep.validCount} NCMs (Versão ${ibptRep.metadata?.versaoIBPT}).`,
          fonte: 'IBPT_CSV',
          vigencia: ibptRep.metadata?.vigenciaInicio || dataSimulada,
        };
        storageService.saveAuditLog(audit);

        showFeedback(`Tabela IBPT atualizada com sucesso (${ibptRep.validCount} alíquotas cadastradas)!`);
      } else if (selectedCsvType === 'NCM') {
        const ncmRep = csvReport as unknown as ReturnType<typeof validateAndParseNcmCsv>;
        const oldNcms = storageService.loadNcms();
        storageService.saveTableBackup('NCM', oldNcms, `Backup automático pré-importação de NCMs via ${csvFileName}`);
        storageService.saveNcms(ncmRep.parsedData);
        showFeedback(`${ncmRep.validCount} NCMs importados com sucesso!`);
      } else if (selectedCsvType === 'UF_MATRIX') {
        const ufRep = csvReport as unknown as ReturnType<typeof validateAndParseUfMatrixCsv>;
        const oldUf = storageService.loadUfRates();
        storageService.saveTableBackup('UF_MATRIX', oldUf, `Backup automático da Matriz UF via ${csvFileName}`);
        storageService.saveUfRates(ufRep.parsedData);
        showFeedback(`Matriz de alíquotas UF atualizada com ${ufRep.validCount} rotas interestaduais!`);
      }

      setTableBackups(storageService.loadTableBackups());
      setCsvReport(null);
      setCsvFileName('');
    } catch (e) {
      showFeedback(`Falha ao salvar tabela: ${e}`, 'error');
    }
  };

  // Restaurar Backup Anterior
  const handleRestoreBackup = (bckId: string) => {
    if (window.confirm('Tem certeza de que deseja restaurar esta versão anterior da tabela?')) {
      const ok = storageService.restoreTableBackup(bckId);
      if (ok) {
        setIbptMetadata(storageService.loadIbptMetadata());
        setIbptEntries(storageService.loadIbptEntries());
        setTableBackups(storageService.loadTableBackups());
        showFeedback('Versão anterior restaurada com sucesso!');
      } else {
        showFeedback('Falha ao restaurar versão do backup.', 'error');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner Principal com Indicadores de Vigência do Sistema */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <div className="flex items-center space-x-2.5 mb-1.5">
              <div className="h-10 w-10 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                <Scale className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  Painel de Vigência Temporal & Transição Tributária
                  <span className="px-2.5 py-0.5 text-xs rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-medium">
                    EC 132/2023
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Controle cronológico de vigência de regras tributárias, fases constitucionais e demonstrativo IBPT.
                </p>
              </div>
            </div>
          </div>

          {/* Seletor de Data de Operação / Referência */}
          <div className="flex flex-wrap items-center gap-3 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Calendar className="h-4 w-4 text-indigo-500" />
              <span>Data da Operação:</span>
            </div>
            <input
              type="date"
              value={dataSimulada}
              onChange={(e) => setDataSimulada(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs focus:ring-2 focus:ring-indigo-500"
            />
            <button
              onClick={() => setDataSimulada(new Date().toISOString().split('T')[0])}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 transition-colors"
              title="Restaurar para a data real de hoje"
            >
              Hoje
            </button>
          </div>
        </div>

        {/* Semáforos de Status dos Tributos na Data Selecionada */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center justify-between">
            <span>Enquadramento Tributário Vigente para {dataSimulada} ({currentSimulatedPhase.titulo}):</span>
            <span className="text-[11px] font-normal normal-case text-slate-400">
              {currentSimulatedPhase.baseLegal}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {/* CBS */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">CBS (Federal)</span>
                <span className={`h-2.5 w-2.5 rounded-full ${simulatedTaxRates.cbs.vigente ? 'bg-emerald-500' : 'bg-slate-300'}`} />
              </div>
              <div className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
                {simulatedTaxRates.cbs.vigente ? `${simulatedTaxRates.cbs.aliquota}%` : '0%'}
              </div>
              <div className="text-[10px] text-slate-500 leading-tight truncate" title={simulatedTaxRates.cbs.descricao}>
                {simulatedTaxRates.cbs.modo === 'TESTE_COMPENSAVEL' ? '🟡 Teste (compensável)' : simulatedTaxRates.cbs.vigente ? '🟢 Vigente plena' : '⚪ Não instituída'}
              </div>
            </div>

            {/* IBS */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">IBS (Subnacional)</span>
                <span className={`h-2.5 w-2.5 rounded-full ${simulatedTaxRates.ibs.vigente ? 'bg-emerald-500' : 'bg-slate-300'}`} />
              </div>
              <div className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
                {simulatedTaxRates.ibs.vigente ? `${simulatedTaxRates.ibs.aliquotaTotal}%` : '0%'}
              </div>
              <div className="text-[10px] text-slate-500 leading-tight truncate" title={simulatedTaxRates.ibs.descricao}>
                {simulatedTaxRates.ibs.modo === 'TESTE_RESIDUAL' ? '🟡 Teste (0,1%)' : simulatedTaxRates.ibs.modo === 'TRANSICAO_GRADUAL' ? '🔵 Transição gradual' : simulatedTaxRates.ibs.vigente ? '🟢 Pleno' : '⚪ Não instituído'}
              </div>
            </div>

            {/* PIS/COFINS */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">PIS / COFINS</span>
                <span className={`h-2.5 w-2.5 rounded-full ${simulatedTaxRates.pis.vigente ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              </div>
              <div className="text-lg font-bold text-slate-800 dark:text-slate-200">
                {simulatedTaxRates.pis.vigente ? '3,65%+' : 'EXTINTO'}
              </div>
              <div className="text-[10px] text-slate-500 leading-tight truncate" title={simulatedTaxRates.pis.descricao}>
                {simulatedTaxRates.pis.extinto ? '🔴 Extintos (EC 132)' : '🟢 Vigente tradicional'}
              </div>
            </div>

            {/* ICMS */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">ICMS Estadual</span>
                <span className={`h-2.5 w-2.5 rounded-full ${simulatedTaxRates.icms.vigente ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              </div>
              <div className="text-lg font-bold text-slate-800 dark:text-slate-200">
                {simulatedTaxRates.icms.vigente ? `${Math.round(simulatedTaxRates.icms.fatorReducaoTransicao * 100)}%` : 'EXTINTO'}
              </div>
              <div className="text-[10px] text-slate-500 leading-tight truncate" title={simulatedTaxRates.icms.descricao}>
                {simulatedTaxRates.icms.extinto ? '🔴 Extinto em 2033' : simulatedTaxRates.icms.fatorReducaoTransicao < 1.0 ? '🔵 Redução transição' : '🟢 100% Vigente'}
              </div>
            </div>

            {/* IPI */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">IPI Federal</span>
                <span className={`h-2.5 w-2.5 rounded-full ${simulatedTaxRates.ipi.aliquotaZeroGeral ? 'bg-amber-500' : 'bg-emerald-500'}`} />
              </div>
              <div className="text-lg font-bold text-slate-800 dark:text-slate-200">
                {simulatedTaxRates.ipi.aliquotaZeroGeral ? '0% (Geral)' : 'TIPI'}
              </div>
              <div className="text-[10px] text-slate-500 leading-tight truncate" title={simulatedTaxRates.ipi.descricao}>
                {simulatedTaxRates.ipi.aliquotaZeroGeral ? '🟡 Reduzido a zero (exceto ZFM)' : '🟢 Tabela TIPI plena'}
              </div>
            </div>

            {/* Imposto Seletivo (IS) */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Imposto Seletivo</span>
                <span className={`h-2.5 w-2.5 rounded-full ${simulatedTaxRates.is.vigente ? 'bg-amber-500' : 'bg-slate-300'}`} />
              </div>
              <div className="text-lg font-bold text-slate-800 dark:text-slate-200">
                {simulatedTaxRates.is.vigente ? 'Seletivo' : '0%'}
              </div>
              <div className="text-[10px] text-slate-500 leading-tight truncate" title={simulatedTaxRates.is.descricao}>
                {simulatedTaxRates.is.vigente ? '🟡 Bens nocivos (Art. 153 CF)' : '⚪ Não aplicável'}
              </div>
            </div>

            {/* IBPT Transparência */}
            <div className={`p-3 rounded-xl border ${ibptStatus.status === 'VIGENTE' ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800' : 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800'}`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Tabela IBPT</span>
                <span className={`h-2.5 w-2.5 rounded-full ${ibptStatus.status === 'VIGENTE' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              </div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                v{ibptMetadata.versaoIBPT}
              </div>
              <div className="text-[10px] text-slate-500 leading-tight truncate" title={ibptStatus.mensagem}>
                {ibptStatus.status === 'VIGENTE' ? `🟢 Válida (${ibptStatus.diasRestantes}d)` : `🟠 ${ibptStatus.status}`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Alert */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center justify-between border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
          }`}
        >
          <span>{feedback.msg}</span>
          <button onClick={() => setFeedback(null)} className="text-xs font-bold uppercase underline">
            Fechar
          </button>
        </div>
      )}

      {/* Abas de Navegação */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab('timeline')}
          className={`px-4 py-2 text-sm font-bold rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'timeline'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>Cronograma Constitucional da Reforma</span>
        </button>

        <button
          onClick={() => setActiveTab('simulator')}
          className={`px-4 py-2 text-sm font-bold rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'simulator'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Search className="h-4 w-4" />
          <span>Simulador Temporal por Data & NCM</span>
        </button>

        <button
          onClick={() => setActiveTab('alerts')}
          className={`px-4 py-2 text-sm font-bold rounded-xl transition-all flex items-center space-x-2 relative ${
            activeTab === 'alerts'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <AlertTriangle className="h-4 w-4" />
          <span>Alertas de Vigência ({vigenciaAlerts.length})</span>
          {vigenciaAlerts.length > 0 && (
            <span className="h-2 w-2 rounded-full bg-rose-500 absolute top-2 right-2 animate-pulse" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('csv_import')}
          className={`px-4 py-2 text-sm font-bold rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'csv_import'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Upload className="h-4 w-4" />
          <span>Upload de Tabelas Fiscais (.CSV)</span>
        </button>
      </div>

      {/* ABA 1: CRONOGRAMA CONSTITUCIONAL DA REFORMA */}
      {activeTab === 'timeline' && (
        <div className="space-y-6">
          {/* Seletor de Fases da Reforma */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {TAX_TRANSITION_PHASES.map((phase) => {
              const isSelected = selectedPhaseId === phase.id;
              const isCurrentDateInThisPhase = currentSimulatedPhase.id === phase.id;

              return (
                <button
                  key={phase.id}
                  onClick={() => setSelectedPhaseId(phase.id)}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      {phase.anoInicio} {phase.anoFim !== phase.anoInicio ? `a ${phase.anoFim}` : ''}
                    </span>
                    {isCurrentDateInThisPhase && (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                        HOJE
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white mb-1">
                    {phase.titulo.split('(')[0]}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {phase.resumo}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Detalhe da Fase Selecionada */}
          {(() => {
            const phase = TAX_TRANSITION_PHASES.find((p) => p.id === selectedPhaseId) || TAX_TRANSITION_PHASES[1];
            return (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <span className="px-3 py-1 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                      Período de Vigência: {phase.dataInicio} até {phase.dataFim}
                    </span>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-2">
                      {phase.titulo}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                      {phase.descricaoCompleta}
                    </p>
                  </div>
                  <div className="text-right text-xs text-slate-500 font-mono">
                    <div>Base Legal:</div>
                    <div className="font-bold text-slate-700 dark:text-slate-300">{phase.baseLegal}</div>
                  </div>
                </div>

                {/* Tabela de Incidência de Cada Tributo na Fase */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                        <th className="py-3 px-4 font-bold text-slate-700 dark:text-slate-200">Tributo</th>
                        <th className="py-3 px-4 font-bold text-slate-700 dark:text-slate-200">Situação Legal</th>
                        <th className="py-3 px-4 font-bold text-slate-700 dark:text-slate-200">Alíquota Oficial / Escalonamento</th>
                        <th className="py-3 px-4 font-bold text-slate-700 dark:text-slate-200">Mecanismo e Observações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {/* CBS */}
                      <tr>
                        <td className="py-3 px-4 font-bold text-indigo-600 dark:text-indigo-400">CBS (Federal)</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${phase.tributos.cbs.vigente ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-100 text-slate-600'}`}>
                            {phase.tributos.cbs.vigente ? 'Vigente' : 'Não instituída'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold">
                          {phase.tributos.cbs.aliquotaReferenciaPct}%
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{phase.tributos.cbs.observacoes}</td>
                      </tr>

                      {/* IBS */}
                      <tr>
                        <td className="py-3 px-4 font-bold text-indigo-600 dark:text-indigo-400">IBS (Subnacional)</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${phase.tributos.ibs.vigente ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-100 text-slate-600'}`}>
                            {phase.tributos.ibs.vigente ? 'Vigente' : 'Não instituído'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold">
                          {phase.tributos.ibs.aliquotaTotalReferenciaPct}%
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{phase.tributos.ibs.observacoes}</td>
                      </tr>

                      {/* PIS / COFINS */}
                      <tr>
                        <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-300">PIS / COFINS</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${phase.tributos.pis.extinto ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'}`}>
                            {phase.tributos.pis.extinto ? 'Extintos' : 'Vigentes'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold">
                          {phase.tributos.pis.extinto ? '0% / 0%' : '0,65% a 1,65% (PIS) | 3,0% a 7,6% (COFINS)'}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{phase.tributos.pis.observacoes}</td>
                      </tr>

                      {/* ICMS */}
                      <tr>
                        <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-300">ICMS</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${phase.tributos.icms.extinto ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'}`}>
                            {phase.tributos.icms.extinto ? 'Extinto' : `${phase.tributos.icms.percentualCobrancaIntegral}% cobrado`}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold">
                          {phase.tributos.icms.extinto ? '0%' : `${phase.tributos.icms.percentualCobrancaIntegral}% da alíquota estadual`}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{phase.tributos.icms.observacoes}</td>
                      </tr>

                      {/* IPI */}
                      <tr>
                        <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-300">IPI</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {phase.tributos.ipi.modo === 'INTEGRAL' ? 'TIPI Integral' : 'Redução a Zero'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold">
                          {phase.tributos.ipi.modo === 'INTEGRAL' ? 'Conforme NCM' : '0% (Geral) / TIPI (ZFM)'}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{phase.tributos.ipi.observacoes}</td>
                      </tr>

                      {/* Imposto Seletivo */}
                      <tr>
                        <td className="py-3 px-4 font-bold text-purple-600 dark:text-purple-400">Imposto Seletivo (IS)</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${phase.tributos.is.vigente ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' : 'bg-slate-100 text-slate-600'}`}>
                            {phase.tributos.is.vigente ? 'Vigente para bens nocivos' : 'Não aplicável'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold">
                          {phase.tributos.is.vigente ? 'Alíquotas específicas por lei' : '0%'}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{phase.tributos.is.observacoes}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ABA 2: SIMULADOR TEMPORAL POR DATA E NCM */}
      {activeTab === 'simulator' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-500" />
              Simulador Fiscal de Vigência Temporal
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Escolha uma data no passado, presente ou futuro e veja como o sistema apura exatamente as regras válidas naquele momento.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Data da Simulação
              </label>
              <input
                type="date"
                value={dataSimulada}
                onChange={(e) => setDataSimulada(e.target.value)}
                className="w-full px-3 py-2 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                NCM do Produto
              </label>
              <input
                type="text"
                value={simNcm}
                onChange={(e) => setSimNcm(e.target.value)}
                placeholder="Ex: 8471.30.12"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Valor da Operação (R$)
              </label>
              <input
                type="number"
                value={simValor}
                onChange={(e) => setSimValor(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Resultado da Apuração na Data */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Quadro de Tributos Apurados */}
            <div className="p-5 rounded-xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/30 dark:bg-indigo-950/20 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                  Apuração Oficial na Data ({dataSimulada})
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300">
                  {simResultado.phase.id}
                </span>
              </div>

              <div className="space-y-2 text-xs divide-y divide-indigo-100 dark:divide-indigo-900/50">
                <div className="flex justify-between py-1.5">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">CBS Federal:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {simResultado.cbs.aliquota}% (R$ {(simValor * (simResultado.cbs.aliquota / 100)).toFixed(2)})
                  </span>
                </div>

                <div className="flex justify-between py-1.5">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">IBS Subnacional:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {simResultado.ibs.aliquotaTotal}% (R$ {(simValor * (simResultado.ibs.aliquotaTotal / 100)).toFixed(2)})
                  </span>
                </div>

                <div className="flex justify-between py-1.5">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">PIS (Federal):</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {simResultado.pis.extinto ? 'EXTINTO (0%)' : '0,65%'}
                  </span>
                </div>

                <div className="flex justify-between py-1.5">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">COFINS (Federal):</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {simResultado.cofins.extinto ? 'EXTINTA (0%)' : '3,00%'}
                  </span>
                </div>

                <div className="flex justify-between py-1.5">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">ICMS Estadual:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {simResultado.icms.extinto ? 'EXTINTO (0%)' : `${Math.round(simResultado.icms.fatorReducaoTransicao * 100)}% da alíquota nominal`}
                  </span>
                </div>

                <div className="flex justify-between py-1.5">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">Imposto Seletivo:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {simResultado.is.aplicavelAoNcm ? `${simResultado.is.aliquotaSugerida}%` : 'Não aplicável'}
                  </span>
                </div>
              </div>
            </div>

            {/* Demonstrativo IBPT (Lei 12.741/2012) */}
            <div className="p-5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/30 dark:bg-emerald-950/20 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
                  Transparência Fiscal IBPT (Lei 12.741/12)
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300">
                  v{simIbpt.versaoIBPT}
                </span>
              </div>

              <div className="space-y-2 text-xs divide-y divide-emerald-100 dark:divide-emerald-900/50">
                <div className="flex justify-between py-1.5">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">Tributos Federais Aprox.:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {simIbpt.aliquotaFederal.toFixed(2)}% (R$ {simIbpt.valorFederalReais.toFixed(2)})
                  </span>
                </div>

                <div className="flex justify-between py-1.5">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">Tributos Estaduais Aprox.:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {simIbpt.aliquotaEstadual.toFixed(2)}% (R$ {simIbpt.valorEstadualReais.toFixed(2)})
                  </span>
                </div>

                <div className="flex justify-between py-1.5">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">Tributos Municipais Aprox.:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {simIbpt.aliquotaMunicipal.toFixed(2)}% (R$ {simIbpt.valorMunicipalReais.toFixed(2)})
                  </span>
                </div>

                <div className="flex justify-between py-2 border-t font-bold text-emerald-800 dark:text-emerald-300">
                  <span>Carga Total Estimada no Preço:</span>
                  <span className="font-mono text-sm">
                    {simIbpt.aliquotaTotal.toFixed(2)}% (R$ {simIbpt.valorTotalTributosReais.toFixed(2)})
                  </span>
                </div>
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg text-[11px] text-slate-500 dark:text-slate-400 italic border border-slate-200 dark:border-slate-800">
                {simIbpt.textoLeiTransparencia}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: ALERTAS DE VIGÊNCIA PROGRESSIVOS */}
      {activeTab === 'alerts' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Monitor de Prazos e Alertas de Vigência
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              O sistema avisa proativamente com 90, 60, 30, 15 e 7 dias de antecedência para viradas de fase constitucional e regras expirando.
            </p>
          </div>

          {vigenciaAlerts.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
              <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-2" />
              <div className="font-bold text-sm text-emerald-900 dark:text-emerald-200">
                Nenhum alerta crítico de vigência para a data atual
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Todas as regras cadastradas e fases constitucionais estão operando em conformidade com o cronograma legal.
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {vigenciaAlerts.map((alert) => {
                const isUrgent = alert.urgencia === 'URGENTE_7D' || alert.urgencia === 'EXPIRADA';
                const isWarning = alert.urgencia === 'NECESSARIA_15D' || alert.urgencia === 'RECOMENDADA_30D';

                return (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isUrgent
                        ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60'
                        : isWarning
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60'
                        : 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/60'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="mt-0.5">
                        {isUrgent ? (
                          <ShieldAlert className="h-5 w-5 text-rose-500" />
                        ) : (
                          <AlertTriangle className="h-5 w-5 text-amber-500" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 dark:text-white">
                            {alert.titulo}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase ${
                              isUrgent
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200'
                                : isWarning
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'
                                : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200'
                            }`}
                          >
                            {alert.urgencia}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                          {alert.mensagem}
                        </p>
                        <p className="text-[11px] text-slate-500 italic mt-1">
                          Ação: {alert.acaoRecomendada}
                        </p>
                      </div>
                    </div>

                    <div className="text-right sm:self-center shrink-0">
                      <div className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                        {alert.diasRestantes >= 0 ? `${alert.diasRestantes} dias restantes` : 'Expirada'}
                      </div>
                      <div className="text-[11px] text-slate-400">Data: {alert.dataEvento}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ABA 4: UPLOAD DE TABELAS FISCAIS (.CSV) */}
      {activeTab === 'csv_import' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-indigo-500" />
                Importação e Atualização Segura de Tabelas Fiscais (.CSV)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Atualize a Tabela IBPT oficial, catálogo de NCMs ou Matriz UF sem risco: validação de cabeçalhos, pré-visualização e backup automático da versão anterior.
              </p>
            </div>

            {/* Tipo de Tabela para Upload */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCsvType('IBPT');
                  setCsvReport(null);
                }}
                className={`p-4 rounded-xl border text-left transition-all ${
                  selectedCsvType === 'IBPT'
                    ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="font-bold text-sm text-slate-900 dark:text-white mb-1">
                  1. Tabela IBPT Oficial
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Formato IBPT (.csv delimitado por ponto e vírgula).
                </div>
                <div className="text-[10px] text-indigo-600 dark:text-indigo-400 mt-2 font-mono">
                  Ativa: v{ibptMetadata.versaoIBPT} ({ibptEntries.length} itens)
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedCsvType('NCM');
                  setCsvReport(null);
                }}
                className={`p-4 rounded-xl border text-left transition-all ${
                  selectedCsvType === 'NCM'
                    ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="font-bold text-sm text-slate-900 dark:text-white mb-1">
                  2. Catálogo de NCMs
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Colunas: codigo;descricao;categoria
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedCsvType('UF_MATRIX');
                  setCsvReport(null);
                }}
                className={`p-4 rounded-xl border text-left transition-all ${
                  selectedCsvType === 'UF_MATRIX'
                    ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="font-bold text-sm text-slate-900 dark:text-white mb-1">
                  3. Matriz Interestadual UF
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Colunas: ufOrigem;ufDestino;aliquotaInterna;aliquotaInterestadual
                </div>
              </button>
            </div>

            {/* Input de Arquivo */}
            <div className="p-6 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl text-center bg-slate-50/50 dark:bg-slate-800/20">
              <Upload className="h-10 w-10 text-slate-400 mx-auto mb-2" />
              <label className="block text-sm font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer hover:underline mb-1">
                <span>Clique para selecionar o arquivo .CSV</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Suporta codificação UTF-8 ou ISO-8859-1 com separador ';' ou ','.
              </p>
              {csvFileName && (
                <div className="mt-3 inline-block px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono text-xs">
                  Arquivo selecionado: {csvFileName}
                </div>
              )}
            </div>

            {/* Relatório de Pré-visualização da Importação */}
            {csvReport && (
              <div className="space-y-4 p-5 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/30 dark:bg-indigo-950/20">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-100 dark:border-indigo-900/40 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      Resultado da Validação: {csvReport.fileName}
                    </h3>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Total de linhas: {csvReport.totalLines} | Válidas: {csvReport.validCount} | Inconsistências: {csvReport.errorCount}
                    </div>
                  </div>

                  {csvReport.success && (
                    <button
                      type="button"
                      onClick={handleConfirmImport}
                      className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors flex items-center space-x-2"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>Confirmar & Ativar Atualização</span>
                    </button>
                  )}
                </div>

                {csvReport.metadataExtracted && (
                  <div className="flex flex-wrap gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                    {Object.entries(csvReport.metadataExtracted).map(([k, v]) => (
                      <span key={k} className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        {k}: <strong>{v}</strong>
                      </span>
                    ))}
                  </div>
                )}

                {/* Amostra dos dados válidos */}
                <div>
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Amostra de registros prontos para gravação (5 primeiros):
                  </div>
                  <div className="overflow-x-auto">
                    <pre className="p-3 bg-white dark:bg-slate-900 rounded-xl text-[11px] font-mono border border-slate-200 dark:border-slate-800 max-h-40 overflow-y-auto">
                      {JSON.stringify(csvReport.sampleValid, null, 2)}
                    </pre>
                  </div>
                </div>

                {/* Erros se houver */}
                {csvReport.errors.length > 0 && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-800/60 text-xs">
                    <div className="font-bold text-rose-800 dark:text-rose-300 mb-1">
                      Linhas com inconsistência ignoradas ({csvReport.errors.length}):
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-rose-700 dark:text-rose-400 max-h-32 overflow-y-auto">
                      {csvReport.errors.slice(0, 10).map((err, idx) => (
                        <li key={idx}>
                          Linha {err.line}: {err.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Histórico de Versões e Backups das Tabelas */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="h-4 w-4 text-indigo-500" />
                Histórico de Backups de Tabelas (Rollback de Segurança)
              </h3>
              <span className="text-xs text-slate-400">
                {tableBackups.length} backup(s) disponível(is)
              </span>
            </div>

            {tableBackups.length === 0 ? (
              <p className="text-xs text-slate-500 italic">
                Nenhum backup registrado até o momento. A cada upload de CSV, a versão anterior é salva automaticamente aqui.
              </p>
            ) : (
              <div className="space-y-2">
                {tableBackups.map((bck) => (
                  <div
                    key={bck.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px]">
                          {bck.tipo}
                        </span>
                        <span>{bck.descricao}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Salvo em: {new Date(bck.dataHora).toLocaleString('pt-BR')} (ID: {bck.id})
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRestoreBackup(bck.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center space-x-1.5 self-end sm:self-center transition-colors"
                      title="Restaurar os dados desta versão"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reverter para esta versão</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
