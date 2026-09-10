/**
 * Motor Fiscal de Parâmetros Tributários da Reforma (CBS / IBS)
 *
 * Estrutura versionada e contextualizada em conformidade com a Emenda Constitucional 132/2023.
 *
 * IMPORTANTE:
 * 1. As alíquotas de referência da CBS (Federal) e do IBS (Estadual/Municipal) NÃO são
 *    tratadas como números mágicos ou alíquotas definitivas e imutáveis. Elas são parâmetros
 *    de projeção versionados, sujeitos à regulamentação por Lei Complementar.
 * 2. O NCM NÃO é o único fator determinante da tributação: a apuração fiscal completa
 *    depende de vigência, CST, cClassTrib, regime tributário, tipo de operação e reduções.
 * 3. Diferencia rigorosamente DADOS REAIS DO XML de ESTIMATIVAS / PROJEÇÕES DO SISTEMA.
 */

export type TaxOrigin = 'XML' | 'PROJECTION' | 'NOT_AVAILABLE';

export interface TaxReferenceVersion {
  version: string;
  effectiveDateStart: string;
  effectiveDateEnd?: string;
  description: string;
  cbsStandardReferenceRate: number; // Alíquota oficial de teste de 2026 (0.9%)
  ibsStandardReferenceRate: number; // Alíquota oficial de teste de 2026 (0.1%)
  cbsStandardFullRate?: number; // Projeção plena para 2033 (8.8%)
  ibsStandardFullRate?: number; // Projeção plena para 2033 (17.7%)
  legalBasis: string;
  disclaimer: string;
}

/**
 * Parâmetros de referência vigentes da Reforma Tributária (Ano de Teste 2026)
 * Conforme Art. 125 do ADCT da CF/88 (EC 132/2023)
 */
export const CURRENT_TAX_VERSION: TaxReferenceVersion = {
  version: '2026.1-EC132-TESTE',
  effectiveDateStart: '2026-01-01',
  effectiveDateEnd: '2026-12-31',
  description: 'Fase de Teste Constitucional da Reforma do Consumo (Art. 125 ADCT / EC 132/2023)',
  cbsStandardReferenceRate: 0.9, // Alíquota oficial de teste (compensável contra PIS/COFINS)
  ibsStandardReferenceRate: 0.1, // Alíquota oficial de teste (recolhida pela União)
  cbsStandardFullRate: 8.8,      // Projeção estimada para a fase plena (2033)
  ibsStandardFullRate: 17.7,     // Projeção estimada para a fase plena (2033)
  legalBasis: 'Art. 125 do ADCT da CF/88 (EC 132/2023) e PLP 68/2024',
  disclaimer:
    'Em 2026, vigoram as alíquotas de teste compensatórias: CBS 0,9% e IBS 0,1%. As alíquotas plenas de 8,8% e 17,7% são estimativas para a conclusão da transição em 2033.',
};

export type TaxRegimeType =
  | 'PADRAO'
  | 'ISENTO_CESTA'
  | 'REDUZIDO_60'
  | 'SELETIVO'
  | 'DIFERENCIADO'
  | 'NAO_DETERMINADO';

export interface TaxRuleDefinition {
  id: string;
  ncmPrefix: string;
  description: string;
  regime: TaxRegimeType;
  reductionPercentage: number; // 0 a 100
  cbsRateOverride?: number;
  ibsRateOverride?: number;
  ipiRateOverride?: number;
  legalBasis: string;
}

/**
 * Catálogo de regras de enquadramento tributário estruturadas e versionáveis
 */
export const TAX_RULES_CATALOG: TaxRuleDefinition[] = [
  // --- CESTA BÁSICA NACIONAL (Alíquota Zero / 100% de Redução) ---
  {
    id: 'RULE-CESTA-ARROZ',
    ncmPrefix: '1006',
    description: 'Arroz em grão e derivados da Cesta Básica Nacional',
    regime: 'ISENTO_CESTA',
    reductionPercentage: 100,
    cbsRateOverride: 0,
    ibsRateOverride: 0,
    ipiRateOverride: 0,
    legalBasis: 'EC 132/23 Art. 9º, § 1º (Cesta Básica Nacional - Alíquota Zero)',
  },
  {
    id: 'RULE-CESTA-FEIJAO',
    ncmPrefix: '0713',
    description: 'Feijões e leguminosas secas da Cesta Básica Nacional',
    regime: 'ISENTO_CESTA',
    reductionPercentage: 100,
    cbsRateOverride: 0,
    ibsRateOverride: 0,
    ipiRateOverride: 0,
    legalBasis: 'EC 132/23 Art. 9º, § 1º (Cesta Básica Nacional - Alíquota Zero)',
  },
  {
    id: 'RULE-CESTA-LEITE',
    ncmPrefix: '0401',
    description: 'Leite fluido pasteurizado/UHT e derivados essenciais',
    regime: 'ISENTO_CESTA',
    reductionPercentage: 100,
    cbsRateOverride: 0,
    ibsRateOverride: 0,
    ipiRateOverride: 0,
    legalBasis: 'EC 132/23 Art. 9º, § 1º (Cesta Básica Nacional - Alíquota Zero)',
  },
  {
    id: 'RULE-CESTA-CARNES',
    ncmPrefix: '0201',
    description: 'Carnes bovinas frescas ou refrigeradas',
    regime: 'ISENTO_CESTA',
    reductionPercentage: 100,
    cbsRateOverride: 0,
    ibsRateOverride: 0,
    ipiRateOverride: 0,
    legalBasis: 'PLP 68/24 e EC 132/23 (Proteínas da Cesta Básica Nacional)',
  },
  {
    id: 'RULE-CESTA-AVES',
    ncmPrefix: '0207',
    description: 'Carnes e miudezas de aves frescas ou congeladas',
    regime: 'ISENTO_CESTA',
    reductionPercentage: 100,
    cbsRateOverride: 0,
    ibsRateOverride: 0,
    ipiRateOverride: 0,
    legalBasis: 'PLP 68/24 e EC 132/23 (Proteínas da Cesta Básica Nacional)',
  },

  // --- REGIME DIFERENCIADO / REDUÇÃO DE 60% (Saúde, Medicamentos, Educação) ---
  {
    id: 'RULE-REDUZIDO-MEDICAMENTOS',
    ncmPrefix: '3004',
    description: 'Medicamentos e produtos farmacêuticos essenciais',
    regime: 'REDUZIDO_60',
    reductionPercentage: 60,
    // Com redução de 60%, a alíquota resultante é 40% da referência
    cbsRateOverride: 3.52, // 8.8 * 0.40
    ibsRateOverride: 7.08, // 17.7 * 0.40
    ipiRateOverride: 0,
    legalBasis: 'EC 132/23 Art. 9º, § 2º (Regime Diferenciado - Redução de 60%)',
  },
  {
    id: 'RULE-REDUZIDO-DISPOSITIVOS-MEDICOS',
    ncmPrefix: '9018',
    description: 'Instrumentos e aparelhos para medicina e cirurgia',
    regime: 'REDUZIDO_60',
    reductionPercentage: 60,
    cbsRateOverride: 3.52,
    ibsRateOverride: 7.08,
    ipiRateOverride: 0,
    legalBasis: 'EC 132/23 Art. 9º, § 2º (Dispositivos Médicos - Redução de 60%)',
  },

  // --- REGIME SELETIVO / IPI RESIDUAL (Bebidas Alcoólicas, Cigarros, Automóveis) ---
  {
    id: 'RULE-SELETIVO-BEBIDAS-ALCOOLICAS',
    ncmPrefix: '2203',
    description: 'Cervejas e bebidas alcoólicas (Sujeitas ao Imposto Seletivo)',
    regime: 'SELETIVO',
    reductionPercentage: 0,
    cbsRateOverride: 8.8,
    ibsRateOverride: 17.7,
    ipiRateOverride: 10.0, // Imposto Seletivo projetado
    legalBasis: 'EC 132/23 Art. 153, VIII (Imposto Seletivo sobre bens prejudiciais à saúde)',
  },
  {
    id: 'RULE-SELETIVO-DESTILADOS',
    ncmPrefix: '2208',
    description: 'Bebidas destiladas e licores',
    regime: 'SELETIVO',
    reductionPercentage: 0,
    cbsRateOverride: 8.8,
    ibsRateOverride: 17.7,
    ipiRateOverride: 15.0,
    legalBasis: 'EC 132/23 Art. 153, VIII (Imposto Seletivo)',
  },
  {
    id: 'RULE-SELETIVO-FUMO',
    ncmPrefix: '2402',
    description: 'Cigarros e produtos do tabaco',
    regime: 'SELETIVO',
    reductionPercentage: 0,
    cbsRateOverride: 8.8,
    ibsRateOverride: 17.7,
    ipiRateOverride: 25.0,
    legalBasis: 'EC 132/23 Art. 153, VIII (Imposto Seletivo)',
  },

  // --- BENS DE INFORMÁTICA E ELETRÔNICOS ---
  {
    id: 'RULE-INFO-COMPUTADORES',
    ncmPrefix: '8471',
    description: 'Máquinas automáticas de processamento de dados e periféricos',
    regime: 'PADRAO',
    reductionPercentage: 0,
    cbsRateOverride: 8.8,
    ibsRateOverride: 17.7,
    ipiRateOverride: 0,
    legalBasis: 'EC 132/23 (Regime Geral Padrão do IVA Dual)',
  },
  {
    id: 'RULE-TELECOM-SMARTPHONES',
    ncmPrefix: '8517',
    description: 'Aparelhos telefônicos e equipamentos de telecomunicações',
    regime: 'PADRAO',
    reductionPercentage: 0,
    cbsRateOverride: 8.8,
    ibsRateOverride: 17.7,
    ipiRateOverride: 0,
    legalBasis: 'EC 132/23 (Regime Geral Padrão do IVA Dual)',
  },
];

/**
 * Registro auditável de origem e apuração do cálculo tributário
 */
export interface TaxCalculationRecord {
  source: TaxOrigin;
  sourceLabel: string;
  calculatedAt: string;
  ruleVersion: string;
  ruleId?: string;
  legalBasis: string;
  ncm: string;
  cst?: string;
  cClassTrib?: string;
  regime: TaxRegimeType;
  regimeLabel: string;
  cbsRate: number;
  cbsAmount: number;
  ibsRate: number;
  ibsAmount: number;
  ipiRate: number;
  ipiAmount: number;
  totalTaxRate: number;
  totalTaxAmount: number;
  isEstimated: boolean;
  notes: string;
}

interface EvaluateTaxParams {
  itemValue: number;
  quantity?: number;
  ncm?: string;
  cst?: string;
  cClassTrib?: string;
  xmlCbsRate?: number | null;
  xmlCbsAmount?: number | null;
  xmlIbsRate?: number | null;
  xmlIbsAmount?: number | null;
  xmlIpiRate?: number | null;
  xmlIpiAmount?: number | null;
  referenceVersion?: TaxReferenceVersion;
}

function round2(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Avalia a tributação de um item de forma transparente, registrando a origem exata.
 */
export function evaluateItemTax({
  itemValue,
  quantity = 1,
  ncm = '',
  cst = '',
  cClassTrib = '',
  xmlCbsRate = null,
  xmlCbsAmount = null,
  xmlIbsRate = null,
  xmlIbsAmount = null,
  xmlIpiRate = null,
  xmlIpiAmount = null,
  referenceVersion = CURRENT_TAX_VERSION,
}: EvaluateTaxParams): TaxCalculationRecord {
  const cleanNcm = ncm.replace(/\D/g, '');
  const calculatedAt = new Date().toISOString();

  // CENÁRIO 1: DADOS NATIVOS DO XML (Tags fiscais da Reforma presentes na NF-e)
  if (xmlCbsRate !== null && xmlCbsRate !== undefined && xmlIbsRate !== null && xmlIbsRate !== undefined) {
    const cbsRate = round2(xmlCbsRate);
    const ibsRate = round2(xmlIbsRate);
    const ipiRate = round2(xmlIpiRate ?? 0);

    const cbsAmount =
      xmlCbsAmount !== null && xmlCbsAmount !== undefined
        ? round2(xmlCbsAmount)
        : round2(itemValue * (cbsRate / 100));

    const ibsAmount =
      xmlIbsAmount !== null && xmlIbsAmount !== undefined
        ? round2(xmlIbsAmount)
        : round2(itemValue * (ibsRate / 100));

    const ipiAmount =
      xmlIpiAmount !== null && xmlIpiAmount !== undefined
        ? round2(xmlIpiAmount)
        : round2(itemValue * (ipiRate / 100));

    const totalTaxRate = round2(cbsRate + ibsRate + ipiRate);
    const totalTaxAmount = round2(cbsAmount + ibsAmount + ipiAmount);

    return {
      source: 'XML',
      sourceLabel: 'Informações do XML',
      calculatedAt,
      ruleVersion: 'XML-SEFAZ-NATIVO',
      legalBasis: 'Declaração Fiscal do Documento Eletrônico (NF-e SEFAZ)',
      ncm: cleanNcm,
      cst,
      cClassTrib,
      regime: 'PADRAO',
      regimeLabel: 'Apuração Declarada no XML',
      cbsRate,
      cbsAmount,
      ibsRate,
      ibsAmount,
      ipiRate,
      ipiAmount,
      totalTaxRate,
      totalTaxAmount,
      isEstimated: false,
      notes: `Alíquotas e valores tributários extraídos diretamente das tags da NF-e (CBS ${cbsRate}% / IBS ${ibsRate}%).`,
    };
  }

  // CENÁRIO 2: PROJEÇÃO BASEADA EM REGRAS VERSIONÁVEIS
  // Busca regra cadastrada que case com o NCM
  const matchedRule = TAX_RULES_CATALOG.find(
    (rule) => cleanNcm.length >= 4 && cleanNcm.startsWith(rule.ncmPrefix)
  );

  if (matchedRule) {
    let cbsRate = matchedRule.cbsRateOverride ?? referenceVersion.cbsStandardReferenceRate;
    let ibsRate = matchedRule.ibsRateOverride ?? referenceVersion.ibsStandardReferenceRate;
    let ipiRate = matchedRule.ipiRateOverride ?? (xmlIpiRate && xmlIpiRate > 0 ? xmlIpiRate : 0);

    if (matchedRule.regime === 'ISENTO_CESTA') {
      cbsRate = 0;
      ibsRate = 0;
      ipiRate = 0;
    }

    const cbsAmount = round2(itemValue * (cbsRate / 100));
    const ibsAmount = round2(itemValue * (ibsRate / 100));
    const ipiAmount = round2(itemValue * (ipiRate / 100));
    const totalTaxRate = round2(cbsRate + ibsRate + ipiRate);
    const totalTaxAmount = round2(cbsAmount + ibsAmount + ipiAmount);

    const regimeLabels: Record<TaxRegimeType, string> = {
      ISENTO_CESTA: 'Cesta Básica Nacional (Alíquota Zero)',
      REDUZIDO_60: 'Regime Diferenciado (Redução de 60%)',
      SELETIVO: 'Regime Seletivo / IPI',
      PADRAO: 'Regime Geral da Reforma',
      DIFERENCIADO: 'Tratamento Específico',
      NAO_DETERMINADO: 'Não Determinado',
    };

    return {
      source: 'PROJECTION',
      sourceLabel: 'Projeção por parâmetros tributários',
      calculatedAt,
      ruleVersion: referenceVersion.version,
      ruleId: matchedRule.id,
      legalBasis: matchedRule.legalBasis,
      ncm: cleanNcm,
      cst,
      cClassTrib,
      regime: matchedRule.regime,
      regimeLabel: regimeLabels[matchedRule.regime] || 'Regime Estimado',
      cbsRate,
      cbsAmount,
      ibsRate,
      ibsAmount,
      ipiRate,
      ipiAmount,
      totalTaxRate,
      totalTaxAmount,
      isEstimated: true,
      notes: `Estimativa calculada com base na regra [${matchedRule.id}] para NCM ${cleanNcm}.`,
    };
  }

  // CENÁRIO 3: SE O NCM FOR INFORMADO MAS NÃO TIVER REGRA ESPECÍFICA
  // Aplica projeção de referência geral do regime padrão
  if (cleanNcm.length >= 4) {
    const cbsRate = referenceVersion.cbsStandardReferenceRate;
    const ibsRate = referenceVersion.ibsStandardReferenceRate;
    const ipiRate = xmlIpiRate && xmlIpiRate > 0 ? round2(xmlIpiRate) : 0;

    const cbsAmount = round2(itemValue * (cbsRate / 100));
    const ibsAmount = round2(itemValue * (ibsRate / 100));
    const ipiAmount = round2(itemValue * (ipiRate / 100));
    const totalTaxRate = round2(cbsRate + ibsRate + ipiRate);
    const totalTaxAmount = round2(cbsAmount + ibsAmount + ipiAmount);

    return {
      source: 'PROJECTION',
      sourceLabel: 'Projeção por parâmetros tributários',
      calculatedAt,
      ruleVersion: referenceVersion.version,
      legalBasis: `${referenceVersion.legalBasis} - Alíquotas de Referência Estimadas`,
      ncm: cleanNcm,
      cst,
      cClassTrib,
      regime: 'PADRAO',
      regimeLabel: 'Regime Geral (Alíquotas de Referência)',
      cbsRate,
      cbsAmount,
      ibsRate,
      ibsAmount,
      ipiRate,
      ipiAmount,
      totalTaxRate,
      totalTaxAmount,
      isEstimated: true,
      notes: `Projeção calculada com alíquotas de referência vigentes (CBS ${cbsRate}% + IBS ${ibsRate}%).`,
    };
  }

  // CENÁRIO 4: CLASSIFICAÇÃO FISCAL NÃO DETERMINADA (sem NCM ou NCM inválido)
  return {
    source: 'NOT_AVAILABLE',
    sourceLabel: 'Classificação tributária não determinada',
    calculatedAt,
    ruleVersion: referenceVersion.version,
    legalBasis: 'Incerteza Cadastral / NCM não identificado',
    ncm: cleanNcm || 'NÃO INFORMADO',
    cst,
    cClassTrib,
    regime: 'NAO_DETERMINADO',
    regimeLabel: 'Classificação Pendente',
    cbsRate: 0,
    cbsAmount: 0,
    ibsRate: 0,
    ibsAmount: 0,
    ipiRate: 0,
    ipiAmount: 0,
    totalTaxRate: 0,
    totalTaxAmount: 0,
    isEstimated: true,
    notes:
      'Não foi possível determinar o enquadramento tributário com segurança devido à ausência de NCM ou classificação fiscal no documento.',
  };
}

// ============================================================================
// NOVO MOTOR CENTRALIZADO DE REGRAS TRIBUTÁRIAS BRASILEIRAS (EC 132/23 & CONFAZ)
// ============================================================================

import {
  TaxCalculationContext,
  TaxCalculationResult,
  TaxRule,
  UfTaxRateEntry,
  TaxStatus,
  TaxSourceType,
} from '../types';
import { storageService } from '../services/storageService';
import {
  getTemporalTaxReference,
  calculateVigenciaAlerts,
} from './taxTemporalEngine';
import { calculateIbptEstimate } from './ibptEngine';

export interface CalculateTaxesOptions {
  rules?: TaxRule[];
  ufRates?: UfTaxRateEntry[];
}

/**
 * Motor Fiscal Centralizado: calculateTaxes()
 *
 * Avalia as regras em ordem estrita de prioridade (1 a 7),
 * apura individualmente cada tributo (ICMS, ICMS-ST, DIFAL, FCP, IPI, PIS, COFINS, CBS, IBS, IS),
 * respeita vigências e gera auditoria transparente com memória de cálculo passo a passo.
 */
export function calculateTaxes(
  context: TaxCalculationContext,
  options?: CalculateTaxesOptions
): TaxCalculationResult {
  const rules = options?.rules || storageService.loadTaxRules();
  const ufRates = options?.ufRates || storageService.loadUfRates();

  const cleanNcm = (context.ncm || '').replace(/\D/g, '');
  const currentDate = context.date || (context as any).currentDate || new Date().toISOString().split('T')[0];

  const values = context.values || { valorOperacao: 0 };
  const baseCalculo = round2(
    Math.max(
      0,
      (values.valorOperacao || 0) +
        (values.valorFrete || 0) +
        (values.valorSeguro || 0) +
        (values.valorOutrasDespesas || 0) -
        (values.valorDesconto || 0)
    )
  );

  const isOperacaoInterna =
    (context.originState || '').toUpperCase() === (context.destinationState || '').toUpperCase();
  const isImportado = ['1', '2', '3', '8'].includes(String(context.productOrigin || '0'));

  // 1. FILTRAGEM POR VIGÊNCIA E STATUS ATIVO
  const activeRules = rules.filter((r) => {
    if (r.status !== 'ATIVO') return false;
    if (r.vigencia?.validFrom && r.vigencia.validFrom > currentDate) return false;
    if (r.vigencia?.validTo && r.vigencia.validTo < currentDate) return false;
    return true;
  });

  // 2. BUSCA EM CASCATA DE PRIORIDADE (PRIORIDADES 1 A 7)
  let matchedRule: TaxRule | null = null;
  let priorityApplied = 7;
  let taxStatus: TaxStatus = 'NAO_CONFIGURADA';
  let taxSource: TaxSourceType = 'NAO_DETERMINADO';

  // PRIORIDADE 1: Regra exata: NCM + CFOP + UF origem + UF destino + regime/classificação
  matchedRule =
    activeRules.find((r) => {
      const matchNcm = cleanNcm && r.produto.ncm.replace(/\D/g, '') && (cleanNcm.startsWith(r.produto.ncm.replace(/\D/g, '')) || r.produto.ncm.replace(/\D/g, '').startsWith(cleanNcm));
      const matchCfop = !r.operacao.cfop || r.operacao.cfop === context.cfop;
      const matchUfOrig = !r.localizacao.ufOrigem || r.localizacao.ufOrigem === context.originState;
      const matchUfDest = !r.localizacao.ufDestino || r.localizacao.ufDestino === context.destinationState;
      const matchRegime = !r.contribuinte.regimeTributario || r.contribuinte.regimeTributario === context.regimeTributario;
      const matchClass = !r.classificacao.cClassTrib || r.classificacao.cClassTrib === context.cClassTrib;
      return matchNcm && matchCfop && matchUfOrig && matchUfDest && matchRegime && matchClass && r.prioridade === 1;
    }) || null;

  if (matchedRule) {
    priorityApplied = 1;
    taxStatus = 'REGRA_ENCONTRADA';
    taxSource = matchedRule.fonte || 'REGRA_CONFIGURADA';
  }

  // PRIORIDADE 2: NCM + CFOP + UF Origem/Destino
  if (!matchedRule) {
    matchedRule =
      activeRules.find((r) => {
        const matchNcm = cleanNcm && r.produto.ncm.replace(/\D/g, '') && (cleanNcm.startsWith(r.produto.ncm.replace(/\D/g, '')) || r.produto.ncm.replace(/\D/g, '').startsWith(cleanNcm));
        const matchCfop = !r.operacao.cfop || r.operacao.cfop === context.cfop;
        const matchUfOrig = !r.localizacao.ufOrigem || r.localizacao.ufOrigem === context.originState;
        const matchUfDest = !r.localizacao.ufDestino || r.localizacao.ufDestino === context.destinationState;
        return matchNcm && matchCfop && (matchUfOrig || matchUfDest) && r.prioridade <= 2;
      }) || null;

    if (matchedRule) {
      priorityApplied = 2;
      taxStatus = 'REGRA_ENCONTRADA';
      taxSource = matchedRule.fonte || 'REGRA_CONFIGURADA';
    }
  }

  // PRIORIDADE 3: NCM + Tipo de Operação
  if (!matchedRule) {
    matchedRule =
      activeRules.find((r) => {
        const matchNcm = cleanNcm && r.produto.ncm.replace(/\D/g, '') && (cleanNcm.startsWith(r.produto.ncm.replace(/\D/g, '')) || r.produto.ncm.replace(/\D/g, '').startsWith(cleanNcm));
        const matchTipo = !r.operacao.tipoOperacao || r.operacao.tipoOperacao === context.operationType;
        return matchNcm && matchTipo;
      }) || null;

    if (matchedRule) {
      priorityApplied = 3;
      taxStatus = 'REGRA_PARCIAL';
      taxSource = matchedRule.fonte || 'REGRA_CONFIGURADA';
    }
  }

  // PRIORIDADE 4: Classificação Tributária (cClassTrib ou CST)
  if (!matchedRule && (context.cClassTrib || context.cst)) {
    matchedRule =
      activeRules.find((r) => {
        const matchCClass = context.cClassTrib && r.classificacao.cClassTrib === context.cClassTrib;
        const matchCst = context.cst && r.classificacao.cst === context.cst;
        return matchCClass || matchCst;
      }) || null;

    if (matchedRule) {
      priorityApplied = 4;
      taxStatus = 'REGRA_PARCIAL';
      taxSource = matchedRule.fonte || 'TABELA_OFICIAL';
    }
  }

  // PRIORIDADE 5: Regra específica da UF na Matriz
  const ufMatrixMatch = ufRates.find(
    (u) => u.ufOrigem === context.originState && u.ufDestino === context.destinationState
  );

  if (!matchedRule && ufMatrixMatch) {
    priorityApplied = 5;
    taxStatus = 'REGRA_PARCIAL';
    taxSource = 'TABELA_OFICIAL';
  }

  // PRIORIDADE 6: Regra Geral do Catálogo ou Projeção preliminar da Reforma
  if (!matchedRule && cleanNcm.length >= 4) {
    priorityApplied = 6;
    taxStatus = 'PROJECAO';
    taxSource = 'PROJECAO';
  }

  const warnings: string[] = [];
  const explanationSteps: Array<{ title: string; detail: string; valueStr: string }> = [];

  // Obtenção da referência temporal e fase constitucional oficial da Reforma
  const temporalRef = getTemporalTaxReference(currentDate, cleanNcm, false);

  if (temporalRef.seguranca.regraBloqueada) {
    warnings.push(`TRAVA DE SEGURANÇA FISCAL: ${temporalRef.seguranca.motivoBloqueio}`);
  }
  if (temporalRef.seguranca.avisos.length > 0) {
    warnings.push(...temporalRef.seguranca.avisos);
  }

  explanationSteps.push({
    title: 'Contexto da Operação Fiscal & Fase Constitucional',
    detail: `Origem: ${context.originState} -> Destino: ${context.destinationState} | Operação: ${context.operationType} | CFOP: ${context.cfop || 'Não informado'} | NCM: ${context.ncm || 'Não informado'} | Data: ${currentDate} [${temporalRef.phase.titulo}]`,
    valueStr: `Base R$ ${baseCalculo.toFixed(2)}`,
  });

  if (matchedRule) {
    explanationSteps.push({
      title: `Regra Aplicada: ${matchedRule.nome} (Prioridade ${priorityApplied})`,
      detail: `${matchedRule.descricao} | Fonte: ${matchedRule.legislacaoFonte || matchedRule.fonte} | Vigência: ${matchedRule.vigencia.validFrom} até ${matchedRule.vigencia.validTo || 'vigente'}`,
      valueStr: `Status: ${taxStatus}`,
    });
  } else if (priorityApplied === 5) {
    explanationSteps.push({
      title: `Alíquotas Oficiais da Matriz Interestadual (Prioridade 5)`,
      detail: `Matriz ${context.originState} -> ${context.destinationState}. Alíquota interna de destino: ${ufMatrixMatch?.aliquotaInterna ?? 'N/A'}% | Interestadual: ${ufMatrixMatch?.aliquotaInterestadual ?? 'N/A'}%`,
      valueStr: 'Tabela Oficial CONFAZ',
    });
  } else {
    warnings.push(
      'Nenhuma regra fiscal específica cadastrada para esta combinação de NCM/UF. Foram aplicados os parâmetros oficiais vigentes para a data da operação.'
    );
  }

  // ==========================================
  // APURAÇÃO DE CADA TRIBUTO INDIVIDUAL
  // ==========================================

  // --- 1. ICMS PRÓPRIO ---
  let icmsAliquota: number | null = null;
  let icmsValor = 0;
  let icmsReducao = 0;
  let icmsTipo: 'INTERNA' | 'INTERESTADUAL' | 'IMPORTACAO' | 'NAO_CONFIGURADO' = 'NAO_CONFIGURADO';
  let icmsStatus = 'NÃO DETERMINADO';
  let icmsExplicacao = '';

  if (temporalRef.icms.extinto) {
    icmsAliquota = 0;
    icmsValor = 0;
    icmsStatus = 'EXTINTO PELA REFORMA';
    icmsExplicacao = temporalRef.icms.descricao;
  } else if (matchedRule?.tributos.icms) {
    const icmsConf = matchedRule.tributos.icms;
    if (icmsConf.isento) {
      icmsAliquota = 0;
      icmsValor = 0;
      icmsStatus = 'ISENTO';
      icmsExplicacao = icmsConf.observacoes || 'Operação isenta de ICMS conforme regra cadastrada.';
    } else {
      icmsReducao = icmsConf.baseCalculoReducaoPct || 0;
      if (isOperacaoInterna) {
        icmsAliquota = icmsConf.aliquotaInterna ?? (ufMatrixMatch?.aliquotaInterna ?? 18.0);
        icmsTipo = 'INTERNA';
      } else {
        if (isImportado) {
          icmsAliquota = 4.0;
          icmsTipo = 'IMPORTACAO';
          icmsExplicacao = 'Alíquota interestadual de 4% para produto importado (Resolução do Senado nº 13/2012).';
        } else {
          icmsAliquota = icmsConf.aliquotaInterestadual ?? (ufMatrixMatch?.aliquotaInterestadual ?? 12.0);
          icmsTipo = 'INTERESTADUAL';
        }
      }

      // Aplica redução gradual de transição constitucional se estiver entre 2029 e 2032
      if (temporalRef.icms.fatorReducaoTransicao < 1.0) {
        icmsAliquota = round2(icmsAliquota * temporalRef.icms.fatorReducaoTransicao);
      }

      const baseReduzida = round2(baseCalculo * (1 - icmsReducao / 100));
      icmsValor = round2(baseReduzida * (icmsAliquota / 100));
      icmsStatus = 'CONFIGURADO';
      if (!icmsExplicacao) {
        icmsExplicacao = `ICMS apurado com alíquota ${icmsTipo.toLowerCase()} de ${icmsAliquota}%${temporalRef.icms.fatorReducaoTransicao < 1.0 ? ` (${Math.round(temporalRef.icms.fatorReducaoTransicao * 100)}% da alíquota nominal na transição)` : ''}${icmsReducao > 0 ? ` e redução de base de ${icmsReducao}%` : ''}.`;
      }
    }
  } else if (ufMatrixMatch) {
    if (isOperacaoInterna) {
      icmsAliquota = ufMatrixMatch.aliquotaInterna ?? 18.0;
      icmsTipo = 'INTERNA';
    } else {
      icmsAliquota = isImportado ? 4.0 : (ufMatrixMatch.aliquotaInterestadual ?? 12.0);
      icmsTipo = isImportado ? 'IMPORTACAO' : 'INTERESTADUAL';
    }

    if (temporalRef.icms.fatorReducaoTransicao < 1.0) {
      icmsAliquota = round2(icmsAliquota * temporalRef.icms.fatorReducaoTransicao);
    }

    icmsValor = round2(baseCalculo * (icmsAliquota / 100));
    icmsStatus = 'MATRIZ OFICIAL';
    icmsExplicacao = `Alíquota oficial de ${icmsAliquota}% baseada na matriz entre ${context.originState} e ${context.destinationState}.`;
  } else {
    icmsStatus = 'NÃO CONFIGURADO';
    icmsExplicacao = 'Alíquota de ICMS não cadastrada para o estado de destino.';
    warnings.push('ICMS próprio não configurado para o fluxo informado.');
  }

  // --- 2. ICMS-ST (Substituição Tributária) ---
  let icmsStAplicavel = false;
  let icmsStBase = 0;
  let icmsStMva = 0;
  let icmsStAliqDestino = 0;
  let icmsStValor = 0;
  let icmsStStatus = 'NÃO APLICÁVEL';
  let icmsStExplicacao = 'Operação sem substituição tributária cadastrada.';

  if (!temporalRef.icms.extinto && matchedRule?.tributos.icmsSt?.aplicavel) {
    const st = matchedRule.tributos.icmsSt;
    icmsStAplicavel = true;
    icmsStMva = st.mvaAjustada || st.mvaOriginal || 0;
    icmsStAliqDestino = st.aliquotaInternaDestino || ufMatrixMatch?.aliquotaInterna || 18.0;
    icmsStBase = round2(baseCalculo * (1 + icmsStMva / 100));
    const debitoSt = round2(icmsStBase * (icmsStAliqDestino / 100));
    icmsStValor = round2(Math.max(0, debitoSt - icmsValor));
    icmsStStatus = 'CONFIGURADO';
    icmsStExplicacao = `Base ST R$ ${icmsStBase.toFixed(2)} (MVA ${icmsStMva}%) com alíquota interna de destino ${icmsStAliqDestino}%, deduzindo ICMS próprio de R$ ${icmsValor.toFixed(2)}.`;
  }

  // --- 3. DIFAL (Diferencial de Alíquota) ---
  let difalAplicavel = false;
  let difalBase = 0;
  let difalAliqInterna = 0;
  let difalAliqInterest = 0;
  let difalAliq = 0;
  let difalValor = 0;
  let difalFcpValor = 0;
  let difalStatus = 'NÃO APLICÁVEL';
  let difalExplicacao = 'DIFAL aplicável apenas em operações interestaduais a consumidor final não contribuinte.';

  if (!temporalRef.icms.extinto && !isOperacaoInterna && context.consumerFinal && !context.isContribuinteIcms) {
    difalAplicavel = true;
    difalBase = baseCalculo;
    difalAliqInterna = matchedRule?.tributos.difal?.aliquotaInternaDestino || ufMatrixMatch?.aliquotaInterna || 18.0;
    difalAliqInterest = icmsAliquota || (isImportado ? 4.0 : (ufMatrixMatch?.aliquotaInterestadual || 12.0));
    difalAliq = Math.max(0, round2(difalAliqInterna - difalAliqInterest));
    difalValor = round2(difalBase * (difalAliq / 100));

    const fcpRate = matchedRule?.tributos.fcp?.aliquota || ufMatrixMatch?.fcpPadrao || 0;
    if (fcpRate > 0) {
      difalFcpValor = round2(difalBase * (fcpRate / 100));
    }

    difalStatus = 'APURADO';
    difalExplicacao = `Diferencial de ${difalAliq}% (${difalAliqInterna}% interna ${context.destinationState} - ${difalAliqInterest}% interestadual). 100% devido ao estado de destino (Convênio 236/2021).`;
  }

  // --- 4. FCP (Fundo de Combate à Pobreza) ---
  let fcpAplicavel = false;
  let fcpAliq = 0;
  let fcpValor = 0;
  let fcpStatus = 'NÃO INCIDENTE';
  let fcpExplicacao = 'Sem incidência de FCP para o produto/UF.';

  const ruleFcp = matchedRule?.tributos.fcp;
  if (!temporalRef.icms.extinto && ruleFcp?.aplicavel && (ruleFcp.aliquota || 0) > 0) {
    fcpAplicavel = true;
    fcpAliq = ruleFcp.aliquota || 0;
    fcpValor = round2(baseCalculo * (fcpAliq / 100));
    fcpStatus = 'CONFIGURADO';
    fcpExplicacao = `FCP de ${fcpAliq}% incidente sobre base de R$ ${baseCalculo.toFixed(2)}.`;
  } else if (!temporalRef.icms.extinto && ufMatrixMatch?.fcpPadrao && ufMatrixMatch.fcpPadrao > 0 && !difalAplicavel) {
    fcpAplicavel = true;
    fcpAliq = ufMatrixMatch.fcpPadrao;
    fcpValor = round2(baseCalculo * (fcpAliq / 100));
    fcpStatus = 'MATRIZ OFICIAL';
    fcpExplicacao = `FCP estadual de ${fcpAliq}% cadastrado para ${context.destinationState}.`;
  }

  // --- 5. IPI ---
  let ipiAplicavel = false;
  let ipiAliq: number | null = null;
  let ipiValor = 0;
  let ipiStatus = 'NÃO INCIDENTE';
  let ipiExplicacao = 'Sem incidência de IPI ou operação não sujeita a industrialização.';

  if (temporalRef.ipi.aliquotaZeroGeral) {
    ipiAliq = 0;
    ipiStatus = 'ALÍQUOTA ZERO (EC 132/23)';
    ipiExplicacao = temporalRef.ipi.descricao;
  } else if (matchedRule?.tributos.ipi) {
    const ipiConf = matchedRule.tributos.ipi;
    if (ipiConf.isento) {
      ipiAliq = 0;
      ipiStatus = 'ISENTO';
      ipiExplicacao = 'Operação isenta de IPI conforme enquadramento fiscal.';
    } else if (ipiConf.aplicavel && ipiConf.aliquota !== undefined) {
      ipiAplicavel = true;
      ipiAliq = ipiConf.aliquota;
      ipiValor = round2(baseCalculo * (ipiAliq / 100));
      ipiStatus = 'CONFIGURADO';
      ipiExplicacao = `IPI apurado com alíquota de ${ipiAliq}% (Enquadramento: ${ipiConf.enquadramento || 'TIPI'}).`;
    }
  }

  // --- 6. PIS ---
  let pisAplicavel = false;
  let pisAliq: number | null = null;
  let pisValor = 0;
  let pisStatus = 'NÃO CONFIGURADO';
  let pisExplicacao = '';

  if (temporalRef.pis.extinto) {
    pisAliq = 0;
    pisStatus = 'EXTINTO PELA REFORMA';
    pisExplicacao = temporalRef.pis.descricao;
  } else if (matchedRule?.tributos.pis) {
    const pisConf = matchedRule.tributos.pis;
    if (pisConf.isento || pisConf.aliquota === 0) {
      pisAliq = 0;
      pisStatus = 'ALÍQUOTA ZERO / ISENTO';
      pisExplicacao = 'PIS a alíquota zero ou isenção legal conforme CST informado.';
    } else {
      pisAplicavel = true;
      pisAliq = pisConf.aliquota ?? 0.65;
      pisValor = round2(baseCalculo * (pisAliq / 100));
      pisStatus = 'CONFIGURADO';
      pisExplicacao = `PIS apurado a ${pisAliq}% (${pisConf.modalidade || 'Regime Cumulativo/Não-cumulativo'}).`;
    }
  } else {
    if (context.regimeTributario === 'LUCRO_PRESUMIDO') {
      pisAliq = 0.65;
      pisValor = round2(baseCalculo * (pisAliq / 100));
      pisStatus = 'PADRÃO PRESUMIDO';
      pisExplicacao = 'Alíquota padrão de 0,65% para Lucro Presumido.';
    } else if (context.regimeTributario === 'LUCRO_REAL') {
      pisAliq = 1.65;
      pisValor = round2(baseCalculo * (pisAliq / 100));
      pisStatus = 'PADRÃO NÃO-CUMULATIVO';
      pisExplicacao = 'Alíquota padrão de 1,65% para Lucro Real.';
    } else {
      pisAliq = 0;
      pisStatus = 'SIMPLES NACIONAL';
      pisExplicacao = 'PIS recolhido em guia única no DAS do Simples Nacional.';
    }
  }

  // --- 7. COFINS ---
  let cofinsAplicavel = false;
  let cofinsAliq: number | null = null;
  let cofinsValor = 0;
  let cofinsStatus = 'NÃO CONFIGURADO';
  let cofinsExplicacao = '';

  if (temporalRef.cofins.extinto) {
    cofinsAliq = 0;
    cofinsStatus = 'EXTINTA PELA REFORMA';
    cofinsExplicacao = temporalRef.cofins.descricao;
  } else if (matchedRule?.tributos.cofins) {
    const cConf = matchedRule.tributos.cofins;
    if (cConf.isento || cConf.aliquota === 0) {
      cofinsAliq = 0;
      cofinsStatus = 'ALÍQUOTA ZERO / ISENTO';
      cofinsExplicacao = 'COFINS a alíquota zero ou isenção legal.';
    } else {
      cofinsAplicavel = true;
      cofinsAliq = cConf.aliquota ?? 3.0;
      cofinsValor = round2(baseCalculo * (cofinsAliq / 100));
      cofinsStatus = 'CONFIGURADO';
      cofinsExplicacao = `COFINS apurado a ${cofinsAliq}% (${cConf.modalidade || 'Regime Cumulativo/Não-cumulativo'}).`;
    }
  } else {
    if (context.regimeTributario === 'LUCRO_PRESUMIDO') {
      cofinsAliq = 3.0;
      cofinsValor = round2(baseCalculo * (cofinsAliq / 100));
      cofinsStatus = 'PADRÃO PRESUMIDO';
      cofinsExplicacao = 'Alíquota padrão de 3,0% para Lucro Presumido.';
    } else if (context.regimeTributario === 'LUCRO_REAL') {
      cofinsAliq = 7.6;
      cofinsValor = round2(baseCalculo * (cofinsAliq / 100));
      cofinsStatus = 'PADRÃO NÃO-CUMULATIVO';
      cofinsExplicacao = 'Alíquota padrão de 7,6% para Lucro Real.';
    } else {
      cofinsAliq = 0;
      cofinsStatus = 'SIMPLES NACIONAL';
      cofinsExplicacao = 'COFINS recolhido em guia única no DAS do Simples Nacional.';
    }
  }

  // --- 8. CBS (Reforma Tributária - Federal) ---
  let cbsAliq: number | null = null;
  let cbsValor = 0;
  let cbsReducao = 0;
  let cbsStatus = 'PROJEÇÃO';
  let cbsExplicacao = '';

  if (!temporalRef.cbs.vigente) {
    cbsAliq = 0;
    cbsValor = 0;
    cbsStatus = 'NÃO APLICÁVEL';
    cbsExplicacao = temporalRef.cbs.descricao;
  } else if (matchedRule?.tributos.cbs) {
    const cbsConf = matchedRule.tributos.cbs;
    cbsReducao = cbsConf.reducaoBasePct || 0;
    if (cbsReducao === 100) {
      cbsAliq = 0;
    } else {
      cbsAliq = cbsConf.aliquota ?? temporalRef.cbs.aliquota;
    }
    const baseReduzida = round2(baseCalculo * (1 - cbsReducao / 100));
    cbsValor = round2(baseReduzida * (cbsAliq / 100));
    cbsStatus = matchedRule.fonte === 'LEGISLACAO' ? 'PREVISTO EM LEI' : 'CONFIGURADO';
    cbsExplicacao = `CBS apurada a ${cbsAliq}%${cbsReducao > 0 ? ` com redução de ${cbsReducao}%` : ''} (${cbsConf.regime || 'Regime Padrão'}). ${temporalRef.cbs.descricao}`;
  } else {
    cbsAliq = temporalRef.cbs.aliquota;
    cbsValor = round2(baseCalculo * (cbsAliq / 100));
    cbsStatus = temporalRef.cbs.modo === 'TESTE_COMPENSAVEL' ? 'FASE DE TESTE (EC 132/23)' : 'VIGENTE';
    cbsExplicacao = temporalRef.cbs.descricao;
  }

  // --- 9. IBS (Reforma Tributária - Estadual e Municipal) ---
  let ibsAliqTotal: number | null = null;
  let ibsAliqEstadual = 0;
  let ibsAliqMunicipal = 0;
  let ibsValor = 0;
  let ibsReducao = 0;
  let ibsStatus = 'PROJEÇÃO';
  let ibsExplicacao = '';

  if (!temporalRef.ibs.vigente) {
    ibsAliqTotal = 0;
    ibsValor = 0;
    ibsStatus = 'NÃO APLICÁVEL';
    ibsExplicacao = temporalRef.ibs.descricao;
  } else if (matchedRule?.tributos.ibs) {
    const ibsConf = matchedRule.tributos.ibs;
    ibsReducao = ibsConf.reducaoBasePct || 0;
    if (ibsReducao === 100) {
      ibsAliqTotal = 0;
      ibsAliqEstadual = 0;
      ibsAliqMunicipal = 0;
    } else {
      ibsAliqTotal = ibsConf.aliquotaTotal ?? temporalRef.ibs.aliquotaTotal;
      ibsAliqEstadual = ibsConf.aliquotaEstadual ?? temporalRef.ibs.aliquotaEstadual;
      ibsAliqMunicipal = ibsConf.aliquotaMunicipal ?? temporalRef.ibs.aliquotaMunicipal;
    }
    const baseReduzida = round2(baseCalculo * (1 - ibsReducao / 100));
    ibsValor = round2(baseReduzida * (ibsAliqTotal / 100));
    ibsStatus = matchedRule.fonte === 'LEGISLACAO' ? 'PREVISTO EM LEI' : 'CONFIGURADO';
    ibsExplicacao = `IBS apurado a ${ibsAliqTotal}% (Estadual ${ibsAliqEstadual}% + Municipal ${ibsAliqMunicipal}%)${ibsReducao > 0 ? ` com redução de ${ibsReducao}%` : ''}. ${temporalRef.ibs.descricao}`;
  } else {
    ibsAliqTotal = temporalRef.ibs.aliquotaTotal;
    ibsAliqEstadual = temporalRef.ibs.aliquotaEstadual;
    ibsAliqMunicipal = temporalRef.ibs.aliquotaMunicipal;
    ibsValor = round2(baseCalculo * (ibsAliqTotal / 100));
    ibsStatus = temporalRef.ibs.modo === 'TESTE_RESIDUAL' ? 'FASE DE TESTE (EC 132/23)' : 'VIGENTE';
    ibsExplicacao = temporalRef.ibs.descricao;
  }

  // --- 10. IS (Imposto Seletivo) ---
  let isAplicavel = false;
  let isAliq: number | null = 0;
  let isValor = 0;
  let isStatus = 'NÃO APLICÁVEL';
  let isExplicacao = temporalRef.is.descricao;

  if (temporalRef.is.vigente && temporalRef.is.aplicavelAoNcm) {
    isAplicavel = true;
    isAliq = matchedRule?.tributos.is?.aliquota || temporalRef.is.aliquotaSugerida;
    isValor = round2(baseCalculo * (isAliq / 100));
    isStatus = 'CONFIGURADO';
    isExplicacao = `Imposto Seletivo incidente à alíquota de ${isAliq}% nos termos do Art. 153, VIII da CF/88.`;
  }

  // --- 11. CÁLCULO DE TRIBUTOS APROXIMADOS IBPT (Lei 12.741/2012) ---
  const ibptMetadata = storageService.loadIbptMetadata();
  const ibptEntries = storageService.loadIbptEntries();
  const ibptEstimate = calculateIbptEstimate(
    cleanNcm,
    baseCalculo,
    isImportado,
    ibptMetadata,
    ibptEntries
  );

  // --- 12. ALERTAS DE VIGÊNCIA TEMPORAL ---
  const vigenciaAlerts = calculateVigenciaAlerts(currentDate, activeRules);

  const totalTributosAtuais = round2(
    icmsValor + (icmsStValor || 0) + (difalValor || 0) + (difalFcpValor || 0) + (fcpValor || 0) + (ipiValor || 0) + (pisValor || 0) + (cofinsValor || 0)
  );

  const totalTributosReforma = round2(
    (cbsValor || 0) + (ibsValor || 0) + (isValor || 0)
  );

  const cargaEfetivaPct = baseCalculo > 0 ? round2((totalTributosAtuais / baseCalculo) * 100) : 0;

  explanationSteps.push({
    title: `Demonstrativo de Apuração Vigente (${temporalRef.phase.anoInicio <= 2026 ? 'Sistema Atual / Teste' : 'Novo Sistema'})`,
    detail: `ICMS: R$ ${icmsValor.toFixed(2)} (${icmsAliquota ?? 0}%) | PIS: R$ ${pisValor.toFixed(2)} | COFINS: R$ ${cofinsValor.toFixed(2)} | IPI: R$ ${ipiValor.toFixed(2)} | CBS: R$ ${cbsValor.toFixed(2)} (${cbsAliq}%) | IBS: R$ ${ibsValor.toFixed(2)} (${ibsAliqTotal}%)`,
    valueStr: `Total R$ ${(totalTributosAtuais + (temporalRef.phase.id === 'TESTE_2026' ? (cbsValor + ibsValor) : 0)).toFixed(2)}`,
  });

  explanationSteps.push({
    title: 'Transparência Fiscal IBPT (Lei Federal nº 12.741/2012)',
    detail: ibptEstimate.textoLeiTransparencia,
    valueStr: `Carga Aprox.: ${ibptEstimate.aliquotaTotal.toFixed(2)}% (R$ ${ibptEstimate.valorTotalTributosReais.toFixed(2)})`,
  });

  return {
    status: taxStatus,
    source: taxSource,
    ruleId: matchedRule?.id,
    ruleName: matchedRule?.nome,
    priorityApplied,
    validFrom: matchedRule?.vigencia.validFrom,
    validTo: matchedRule?.vigencia.validTo,
    totalTributos: totalTributosAtuais,
    cargaEfetivaPct,
    isEstimated: taxStatus === 'PROJECAO' || !matchedRule,
    warnings,
    explanationSteps,

    // Enriquecimento com Vigência Temporal e IBPT
    faseTransicao: temporalRef.phase.titulo,
    vigenciaFase: `${temporalRef.phase.dataInicio} a ${temporalRef.phase.dataFim}`,
    ibpt: {
      aliquotaFederal: ibptEstimate.aliquotaFederal,
      aliquotaEstadual: ibptEstimate.aliquotaEstadual,
      aliquotaMunicipal: ibptEstimate.aliquotaMunicipal,
      aliquotaTotal: ibptEstimate.aliquotaTotal,
      valorTotal: ibptEstimate.valorTotalTributosReais,
      textoTransparencia: ibptEstimate.textoLeiTransparencia,
      versaoIBPT: ibptEstimate.versaoIBPT,
    },
    alertasVigencia: vigenciaAlerts.map((a) => ({
      id: a.id,
      titulo: a.titulo,
      mensagem: a.mensagem,
      urgencia: a.urgencia,
      diasRestantes: a.diasRestantes,
    })),

    icms: {
      aplicavel: (icmsAliquota || 0) > 0 || icmsStatus === 'ISENTO',
      baseCalculo,
      aliquota: icmsAliquota,
      valor: icmsValor,
      reducaoBasePct: icmsReducao,
      tipoAliquota: icmsTipo,
      cst: matchedRule?.classificacao.cst || context.cst || '00',
      status: icmsStatus,
      explicacao: icmsExplicacao,
      regraUtilizada: matchedRule?.id,
      fonte: matchedRule?.legislacaoFonte || 'Matriz Tributária',
    },

    icmsSt: {
      aplicavel: icmsStAplicavel,
      baseCalculo: icmsStBase,
      mva: icmsStMva,
      aliquotaDestino: icmsStAliqDestino,
      aliquota: icmsStAliqDestino,
      valor: icmsStValor,
      status: icmsStStatus,
      explicacao: icmsStExplicacao,
      regraUtilizada: matchedRule?.id,
      fonte: matchedRule?.legislacaoFonte,
    },

    difal: {
      aplicavel: difalAplicavel,
      baseCalculo: difalBase,
      aliquota: difalAliq,
      aliqInterna: difalAliqInterna,
      aliqInterestadual: difalAliqInterest,
      aliqDifal: difalAliq,
      valor: difalValor,
      fcpValor: difalFcpValor,
      status: difalStatus,
      explicacao: difalExplicacao,
      regraUtilizada: matchedRule?.id,
      fonte: 'Convênio ICMS 236/2021',
    },

    fcp: {
      aplicavel: fcpAplicavel,
      baseCalculo,
      aliquota: fcpAliq,
      valor: fcpValor,
      status: fcpStatus,
      explicacao: fcpExplicacao,
      regraUtilizada: matchedRule?.id,
      fonte: 'Legislação Estadual de Combate à Pobreza',
    },

    ipi: {
      aplicavel: ipiAplicavel,
      baseCalculo,
      aliquota: ipiAliq,
      valor: ipiValor,
      enquadramento: matchedRule?.tributos.ipi?.enquadramento,
      status: ipiStatus,
      explicacao: ipiExplicacao,
      regraUtilizada: matchedRule?.id,
      fonte: 'Tabela TIPI / Decreto 11.158/2022',
    },

    pis: {
      aplicavel: pisAplicavel,
      baseCalculo,
      aliquota: pisAliq,
      valor: pisValor,
      modalidade: matchedRule?.tributos.pis?.modalidade,
      status: pisStatus,
      explicacao: pisExplicacao,
      regraUtilizada: matchedRule?.id,
      fonte: 'Lei 10.637/2002 e Lei 9.718/1998',
    },

    cofins: {
      aplicavel: cofinsAplicavel,
      baseCalculo,
      aliquota: cofinsAliq,
      valor: cofinsValor,
      modalidade: matchedRule?.tributos.cofins?.modalidade,
      status: cofinsStatus,
      explicacao: cofinsExplicacao,
      regraUtilizada: matchedRule?.id,
      fonte: 'Lei 10.833/2003 e Lei 9.718/1998',
    },

    cbs: {
      aplicavel: temporalRef.cbs.vigente,
      baseCalculo,
      aliquota: cbsAliq,
      valor: cbsValor,
      reducaoBasePct: cbsReducao,
      cClassTrib: matchedRule?.classificacao.cClassTrib || context.cClassTrib,
      status: cbsStatus,
      explicacao: cbsExplicacao,
      regraUtilizada: matchedRule?.id,
      fonte: matchedRule?.legislacaoFonte || 'EC 132/2023',
    },

    ibs: {
      aplicavel: temporalRef.ibs.vigente,
      baseCalculo,
      aliquota: ibsAliqTotal,
      aliquotaEstadual: ibsAliqEstadual,
      aliquotaMunicipal: ibsAliqMunicipal,
      valor: ibsValor,
      reducaoBasePct: ibsReducao,
      cClassTrib: matchedRule?.classificacao.cClassTrib || context.cClassTrib,
      status: ibsStatus,
      explicacao: ibsExplicacao,
      regraUtilizada: matchedRule?.id,
      fonte: matchedRule?.legislacaoFonte || 'EC 132/2023',
    },

    is: {
      aplicavel: isAplicavel,
      baseCalculo,
      aliquota: isAliq,
      valor: isValor,
      status: isStatus,
      explicacao: isExplicacao,
      regraUtilizada: matchedRule?.id,
      fonte: 'Art. 153, VIII da CF/88',
    },
  };
}
