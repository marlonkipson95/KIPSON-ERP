/**
 * Motor Centralizado de Vigência Temporal e Transição da Reforma Tributária (EC 132/2023)
 *
 * Base Legal Estrita:
 * - Art. 125 do ADCT (Fase de Teste e Compensação 2026 - CBS 0,9% e IBS 0,1%)
 * - Art. 126 do ADCT (Extinção do PIS/COFINS e Início da CBS Plena em 2027/2028)
 * - Art. 128 do ADCT (Transição Gradual do ICMS/ISS para o IBS entre 2029 e 2032)
 * - Art. 129 do ADCT (Extinção Definitiva do ICMS e ISS em 2033)
 * - Art. 153, VIII da CF/88 (Imposto Seletivo - restrito a bens nocivos regulamentados)
 *
 * Princípios do Motor:
 * 1. NUNCA aplicar regras futuras antes da data oficial de vigência.
 * 2. NUNCA manter regra expirada silenciosamente.
 * 3. NUNCA inventar alíquotas ou regras tributárias não previstas em lei.
 */

export type TaxPhaseId =
  | 'PRE_REFORMA_2025'
  | 'TESTE_2026'
  | 'CBS_PLENA_2027_2028'
  | 'TRANSICAO_ICMS_IBS_2029_2032'
  | 'REFORMA_PLENA_2033';

export interface TaxTransitionPhase {
  id: TaxPhaseId;
  anoInicio: number;
  anoFim: number;
  dataInicio: string;
  dataFim: string;
  titulo: string;
  resumo: string;
  descricaoCompleta: string;
  baseLegal: string;
  statusGeral: 'PASSADO' | 'VIGENTE' | 'FUTURO';
  
  // Parâmetros de incidência por tributo na fase
  tributos: {
    cbs: {
      vigente: boolean;
      aliquotaReferenciaPct: number;
      modo: 'NAO_APLICAVEL' | 'TESTE_COMPENSAVEL' | 'PLENO';
      observacoes: string;
    };
    ibs: {
      vigente: boolean;
      aliquotaTotalReferenciaPct: number;
      aliquotaEstadualReferenciaPct: number;
      aliquotaMunicipalReferenciaPct: number;
      modo: 'NAO_APLICAVEL' | 'TESTE_RESIDUAL' | 'TRANSICAO_GRADUAL' | 'PLENO';
      observacoes: string;
    };
    pis: {
      vigente: boolean;
      extinto: boolean;
      aliquotaPresumidoPct: number;
      aliquotaRealPct: number;
      observacoes: string;
    };
    cofins: {
      vigente: boolean;
      extinto: boolean;
      aliquotaPresumidoPct: number;
      aliquotaRealPct: number;
      observacoes: string;
    };
    icms: {
      vigente: boolean;
      extinto: boolean;
      percentualCobrancaIntegral: number; // 100% até 2028, 90% em 2029, ..., 0% em 2033
      observacoes: string;
    };
    iss: {
      vigente: boolean;
      extinto: boolean;
      percentualCobrancaIntegral: number;
      observacoes: string;
    };
    ipi: {
      vigente: boolean;
      modo: 'INTEGRAL' | 'REDUZIDO_ZERO_EXCETO_ZFM';
      observacoes: string;
    };
    is: {
      vigente: boolean;
      regulamentado: boolean;
      observacoes: string;
    };
  };
}

/**
 * Matriz cronológica oficial das Fases de Transição da Reforma Tributária do Consumo
 */
export const TAX_TRANSITION_PHASES: TaxTransitionPhase[] = [
  // 1. Até 31/12/2025: Sistema Tributário Tradicional
  {
    id: 'PRE_REFORMA_2025',
    anoInicio: 1988,
    anoFim: 2025,
    dataInicio: '1988-10-05',
    dataFim: '2025-12-31',
    titulo: 'Sistema Tributário Tradicional (Pré-Reforma)',
    resumo: 'Vigência exclusiva dos tributos tradicionais: ICMS, ISS, IPI, PIS e COFINS.',
    descricaoCompleta:
      'Período anterior à transição da EC 132/2023. CBS e IBS não possuem qualquer incidência. Todos os tributos tradicionais são cobrados integralmente.',
    baseLegal: 'Constituição Federal de 1988 (texto anterior à EC 132/2023)',
    statusGeral: 'PASSADO',
    tributos: {
      cbs: {
        vigente: false,
        aliquotaReferenciaPct: 0,
        modo: 'NAO_APLICAVEL',
        observacoes: 'CBS não instituída nesta data.',
      },
      ibs: {
        vigente: false,
        aliquotaTotalReferenciaPct: 0,
        aliquotaEstadualReferenciaPct: 0,
        aliquotaMunicipalReferenciaPct: 0,
        modo: 'NAO_APLICAVEL',
        observacoes: 'IBS não instituído nesta data.',
      },
      pis: {
        vigente: true,
        extinto: false,
        aliquotaPresumidoPct: 0.65,
        aliquotaRealPct: 1.65,
        observacoes: 'PIS cobrado normalmente (cumulativo ou não-cumulativo).',
      },
      cofins: {
        vigente: true,
        extinto: false,
        aliquotaPresumidoPct: 3.0,
        aliquotaRealPct: 7.6,
        observacoes: 'COFINS cobrada normalmente.',
      },
      icms: {
        vigente: true,
        extinto: false,
        percentualCobrancaIntegral: 100,
        observacoes: 'ICMS cobrado a 100% de acordo com as leis estaduais.',
      },
      iss: {
        vigente: true,
        extinto: false,
        percentualCobrancaIntegral: 100,
        observacoes: 'ISS municipal cobrado integralmente (2% a 5%).',
      },
      ipi: {
        vigente: true,
        modo: 'INTEGRAL',
        observacoes: 'Tabela TIPI em aplicação integral.',
      },
      is: {
        vigente: false,
        regulamentado: false,
        observacoes: 'Imposto Seletivo não existe neste período.',
      },
    },
  },

  // 2. Ano de 2026: Fase de Teste e Compensação (Art. 125 do ADCT)
  {
    id: 'TESTE_2026',
    anoInicio: 2026,
    anoFim: 2026,
    dataInicio: '2026-01-01',
    dataFim: '2026-12-31',
    titulo: 'Ano de Teste / Calibração da Reforma (2026)',
    resumo: 'CBS a 0,9% e IBS a 0,1% compensáveis integralmente contra PIS/COFINS.',
    descricaoCompleta:
      'Período constitucional de teste e calibração das administrações tributárias. A CBS é recolhida à alíquota de 0,9% e o IBS a 0,1% (arrecadado pela União). Ambos os valores recolhidos são 100% compensáveis ou abatidos do PIS e da COFINS apurados na mesma operação.',
    baseLegal: 'Art. 125 do ADCT da CF/88 (incluído pela EC 132/2023)',
    statusGeral: 'VIGENTE',
    tributos: {
      cbs: {
        vigente: true,
        aliquotaReferenciaPct: 0.9,
        modo: 'TESTE_COMPENSAVEL',
        observacoes: 'Alíquota de teste de 0,9% compensável contra o PIS/COFINS devido.',
      },
      ibs: {
        vigente: true,
        aliquotaTotalReferenciaPct: 0.1,
        aliquotaEstadualReferenciaPct: 0.05,
        aliquotaMunicipalReferenciaPct: 0.05,
        modo: 'TESTE_RESIDUAL',
        observacoes: 'Alíquota de teste de 0,1% compensável contra o PIS/COFINS devido.',
      },
      pis: {
        vigente: true,
        extinto: false,
        aliquotaPresumidoPct: 0.65,
        aliquotaRealPct: 1.65,
        observacoes: 'PIS vigente com direito à dedução da CBS/IBS teste recolhidos.',
      },
      cofins: {
        vigente: true,
        extinto: false,
        aliquotaPresumidoPct: 3.0,
        aliquotaRealPct: 7.6,
        observacoes: 'COFINS vigente com direito à dedução da CBS/IBS teste recolhidos.',
      },
      icms: {
        vigente: true,
        extinto: false,
        percentualCobrancaIntegral: 100,
        observacoes: 'ICMS permanece 100% vigente com regras estaduais tradicionais.',
      },
      iss: {
        vigente: true,
        extinto: false,
        percentualCobrancaIntegral: 100,
        observacoes: 'ISS permanece 100% vigente com regras municipais tradicionais.',
      },
      ipi: {
        vigente: true,
        modo: 'INTEGRAL',
        observacoes: 'IPI permanece em vigor integral.',
      },
      is: {
        vigente: false,
        regulamentado: false,
        observacoes: 'Imposto Seletivo ainda não tem incidência em 2026.',
      },
    },
  },

  // 3. Anos 2027 a 2028: CBS Plena, Extinção de PIS/COFINS (Art. 126 do ADCT)
  {
    id: 'CBS_PLENA_2027_2028',
    anoInicio: 2027,
    anoFim: 2028,
    dataInicio: '2027-01-01',
    dataFim: '2028-12-31',
    titulo: 'Vigência Efetiva da CBS e Extinção do PIS/COFINS (2027-2028)',
    resumo: 'PIS e COFINS extintos; CBS integral federal; alíquota zero de IPI (exceto ZFM); IBS mantido a 0,1%.',
    descricaoCompleta:
      'Extinção total e definitiva do PIS e da COFINS. A CBS entra em vigor pleno como tributo federal. O IPI tem suas alíquotas reduzidas a zero para quase a totalidade dos produtos, exceto os fabricados na Zona Franca de Manaus. O IBS permanece na fase teste a 0,1% (0,05% estadual e 0,05% municipal). ICMS e ISS continuam sendo cobrados a 100%. Entra em vigor o Imposto Seletivo.',
    baseLegal: 'Art. 126 do ADCT da CF/88 e PLP 68/2024',
    statusGeral: 'FUTURO',
    tributos: {
      cbs: {
        vigente: true,
        aliquotaReferenciaPct: 8.8, // Projeção oficial de referência federal
        modo: 'PLENO',
        observacoes: 'CBS entra em vigência integral federal, substituindo PIS/COFINS.',
      },
      ibs: {
        vigente: true,
        aliquotaTotalReferenciaPct: 0.1,
        aliquotaEstadualReferenciaPct: 0.05,
        aliquotaMunicipalReferenciaPct: 0.05,
        modo: 'TESTE_RESIDUAL',
        observacoes: 'IBS permanece com alíquota de 0,1% em 2027 e 2028.',
      },
      pis: {
        vigente: false,
        extinto: true,
        aliquotaPresumidoPct: 0,
        aliquotaRealPct: 0,
        observacoes: 'EXTINTO pela EC 132/23. Não pode ser cobrado a partir de 01/01/2027.',
      },
      cofins: {
        vigente: false,
        extinto: true,
        aliquotaPresumidoPct: 0,
        aliquotaRealPct: 0,
        observacoes: 'EXTINTA pela EC 132/23. Não pode ser cobrada a partir de 01/01/2027.',
      },
      icms: {
        vigente: true,
        extinto: false,
        percentualCobrancaIntegral: 100,
        observacoes: 'ICMS cobrado integralmente a 100% de suas alíquotas normais.',
      },
      iss: {
        vigente: true,
        extinto: false,
        percentualCobrancaIntegral: 100,
        observacoes: 'ISS cobrado integralmente a 100%.',
      },
      ipi: {
        vigente: true,
        modo: 'REDUZIDO_ZERO_EXCETO_ZFM',
        observacoes: 'Alíquotas reduzidas a zero, ressalvada a produção concorrente com a ZFM.',
      },
      is: {
        vigente: true,
        regulamentado: true,
        observacoes: 'Imposto Seletivo aplicável estritamente aos produtos nocivos (cigarros, bebidas, veículos, minérios).',
      },
    },
  },

  // 4. Anos 2029 a 2032: Transição Gradativa do ICMS/ISS para o IBS (Art. 128 do ADCT)
  {
    id: 'TRANSICAO_ICMS_IBS_2029_2032',
    anoInicio: 2029,
    anoFim: 2032,
    dataInicio: '2029-01-01',
    dataFim: '2032-12-31',
    titulo: 'Transição Gradativa Subnacional ICMS/ISS -> IBS (2029-2032)',
    resumo: 'Redução escalonada anual de 10% do ICMS/ISS e proporcional aumento do IBS.',
    descricaoCompleta:
      'Transição dos tributos estaduais e municipais para o IBS. Em 2029, o ICMS/ISS é reduzido para 90% e o IBS passa a absorver 10% da alíquota de referência; em 2030, 80% ICMS/ISS e 20% IBS; em 2031, 70% ICMS/ISS e 30% IBS; em 2032, 60% ICMS/ISS e 40% IBS.',
    baseLegal: 'Art. 128 do ADCT da CF/88 (Transição Subnacional)',
    statusGeral: 'FUTURO',
    tributos: {
      cbs: {
        vigente: true,
        aliquotaReferenciaPct: 8.8,
        modo: 'PLENO',
        observacoes: 'CBS plena federal em vigor contínuo.',
      },
      ibs: {
        vigente: true,
        aliquotaTotalReferenciaPct: 17.7, // Escalonado anualmente
        aliquotaEstadualReferenciaPct: 15.0,
        aliquotaMunicipalReferenciaPct: 2.7,
        modo: 'TRANSICAO_GRADUAL',
        observacoes: 'Cobrança proporcional escalonada (10% a 40% da referência).',
      },
      pis: {
        vigente: false,
        extinto: true,
        aliquotaPresumidoPct: 0,
        aliquotaRealPct: 0,
        observacoes: 'EXTINTO.',
      },
      cofins: {
        vigente: false,
        extinto: true,
        aliquotaPresumidoPct: 0,
        aliquotaRealPct: 0,
        observacoes: 'EXTINTA.',
      },
      icms: {
        vigente: true,
        extinto: false,
        percentualCobrancaIntegral: 90, // Variável de acordo com o ano (90%, 80%, 70%, 60%)
        observacoes: 'Redução anual escalonada de 10% da alíquota tradicional.',
      },
      iss: {
        vigente: true,
        extinto: false,
        percentualCobrancaIntegral: 90,
        observacoes: 'Redução anual escalonada equivalente à do ICMS.',
      },
      ipi: {
        vigente: true,
        modo: 'REDUZIDO_ZERO_EXCETO_ZFM',
        observacoes: 'Alíquota zero para generalidade, restrito a produtos ZFM.',
      },
      is: {
        vigente: true,
        regulamentado: true,
        observacoes: 'Imposto Seletivo vigente nos termos da lei.',
      },
    },
  },

  // 5. A partir de 2033: Reforma Integral Plena (Art. 129 do ADCT)
  {
    id: 'REFORMA_PLENA_2033',
    anoInicio: 2033,
    anoFim: 2099,
    dataInicio: '2033-01-01',
    dataFim: '2099-12-31',
    titulo: 'Vigência Integral e Conclusão da Reforma Tributária (2033+)',
    resumo: 'ICMS e ISS totalmente extintos. CBS e IBS plenos (IVA Dual 100% implementado).',
    descricaoCompleta:
      'Extinção total e definitiva de ICMS, ISS e tributos do antigo sistema. O Brasil opera sob o modelo de IVA Dual pleno: CBS (União) e IBS (Estados e Municípios cobrados no destino pelo Comitê Gestor), com alíquota única de referência estimada em 26,5% para o regime geral.',
    baseLegal: 'Art. 129 do ADCT da CF/88 e Art. 156-A da CF/88',
    statusGeral: 'FUTURO',
    tributos: {
      cbs: {
        vigente: true,
        aliquotaReferenciaPct: 8.8,
        modo: 'PLENO',
        observacoes: 'CBS plena federal (alíquota padrão estimada em ~8,8%).',
      },
      ibs: {
        vigente: true,
        aliquotaTotalReferenciaPct: 17.7,
        aliquotaEstadualReferenciaPct: 15.0,
        aliquotaMunicipalReferenciaPct: 2.7,
        modo: 'PLENO',
        observacoes: 'IBS pleno subnacional (alíquota padrão estimada em ~17,7%).',
      },
      pis: {
        vigente: false,
        extinto: true,
        aliquotaPresumidoPct: 0,
        aliquotaRealPct: 0,
        observacoes: 'EXTINTO DEFINITIVAMENTE.',
      },
      cofins: {
        vigente: false,
        extinto: true,
        aliquotaPresumidoPct: 0,
        aliquotaRealPct: 0,
        observacoes: 'EXTINTA DEFINITIVAMENTE.',
      },
      icms: {
        vigente: false,
        extinto: true,
        percentualCobrancaIntegral: 0,
        observacoes: 'EXTINTO DEFINITIVAMENTE em 31/12/2032.',
      },
      iss: {
        vigente: false,
        extinto: true,
        percentualCobrancaIntegral: 0,
        observacoes: 'EXTINTO DEFINITIVAMENTE em 31/12/2032.',
      },
      ipi: {
        vigente: true,
        modo: 'REDUZIDO_ZERO_EXCETO_ZFM',
        observacoes: 'Mantido apenas para bens com diferencial de competitividade da ZFM.',
      },
      is: {
        vigente: true,
        regulamentado: true,
        observacoes: 'Imposto Seletivo plenamente instituído para bens específicos.',
      },
    },
  },
];

/**
 * NCMs específicos sujeitos ao Imposto Seletivo (Art. 153, VIII da CF/88 e PLP 68/2024)
 * O Imposto Seletivo NÃO pode ser aplicado genericamente a qualquer produto!
 */
export const IMPOSTO_SELETIVO_NCM_PREFIXES = [
  '2402', // Charutos, cigarrilhas e cigarros de tabaco
  '2403', // Outros produtos de tabaco
  '2203', // Cervejas de malte
  '2204', // Vinhos de uvas frescas
  '2205', // Vermutes e outros vinhos aromatizados
  '2206', // Outras bebidas fermentadas
  '2207', // Álcool etílico não desnaturado
  '2208', // Aguardentes, licores e outras bebidas espirituosas
  '8703', // Automóveis de passageiros e outros veículos para transporte de pessoas
  '8711', // Motocicletas e ciclomotores
  '8802', // Outros veículos aéreos (aeronaves)
  '8903', // Iates e outros barcos de recreio ou de esporte
  '2709', // Óleos brutos de petróleo ou de minerais betuminosos
  '2711', // Gás de petróleo e outros hidrocarbonetos gasosos
  '2601', // Minérios de ferro e seus concentrados
];

export interface TemporalTaxRates {
  operationDate: string;
  phase: TaxTransitionPhase;
  year: number;

  // Alíquotas apuradas para a data da operação
  cbs: {
    vigente: boolean;
    aliquota: number;
    modo: 'NAO_APLICAVEL' | 'TESTE_COMPENSAVEL' | 'PLENO';
    descricao: string;
    isProjecaoFutura: boolean;
  };

  ibs: {
    vigente: boolean;
    aliquotaTotal: number;
    aliquotaEstadual: number;
    aliquotaMunicipal: number;
    modo: 'NAO_APLICAVEL' | 'TESTE_RESIDUAL' | 'TRANSICAO_GRADUAL' | 'PLENO';
    fatorTransicaoIbs: number; // 0 a 1 (ex: 0.10 em 2029)
    descricao: string;
    isProjecaoFutura: boolean;
  };

  pis: {
    vigente: boolean;
    extinto: boolean;
    aliquotaPadraoPresumido: number;
    aliquotaPadraoReal: number;
    descricao: string;
  };

  cofins: {
    vigente: boolean;
    extinto: boolean;
    aliquotaPadraoPresumido: number;
    aliquotaPadraoReal: number;
    descricao: string;
  };

  icms: {
    vigente: boolean;
    extinto: boolean;
    fatorReducaoTransicao: number; // 1.0 (100%) até 2028; 0.90 em 2029; ...; 0 em 2033
    descricao: string;
  };

  iss: {
    vigente: boolean;
    extinto: boolean;
    fatorReducaoTransicao: number;
    descricao: string;
  };

  ipi: {
    vigente: boolean;
    aliquotaZeroGeral: boolean;
    descricao: string;
  };

  is: {
    vigente: boolean;
    aplicavelAoNcm: boolean;
    aliquotaSugerida: number;
    descricao: string;
  };

  // Trava de segurança
  seguranca: {
    regraBloqueada: boolean;
    motivoBloqueio?: string;
    avisos: string[];
  };
}

/**
 * Identifica com precisão a fase constitucional da Reforma Tributária para uma data de operação.
 */
export function getTaxRegimePhase(operationDateStr?: string): TaxTransitionPhase {
  const dateStr = operationDateStr || new Date().toISOString().split('T')[0];
  const year = parseInt(dateStr.slice(0, 4), 10);

  if (isNaN(year) || year < 1988) {
    // Fallback seguro: fase pré-reforma
    return TAX_TRANSITION_PHASES[0];
  }

  if (year <= 2025) {
    return TAX_TRANSITION_PHASES[0]; // PRE_REFORMA_2025
  }

  if (year === 2026) {
    return TAX_TRANSITION_PHASES[1]; // TESTE_2026
  }

  if (year >= 2027 && year <= 2028) {
    return TAX_TRANSITION_PHASES[2]; // CBS_PLENA_2027_2028
  }

  if (year >= 2029 && year <= 2032) {
    return TAX_TRANSITION_PHASES[3]; // TRANSICAO_ICMS_IBS_2029_2032
  }

  return TAX_TRANSITION_PHASES[4]; // REFORMA_PLENA_2033
}

/**
 * Retorna as alíquotas e condições temporais oficiais para a data informada.
 * NUNCA aplica alíquotas futuras em datas anteriores!
 */
export function getTemporalTaxReference(
  operationDateStr?: string,
  ncmClean: string = '',
  isConcorrenteZfm: boolean = false
): TemporalTaxRates {
  const dateStr = operationDateStr || new Date().toISOString().split('T')[0];
  const year = parseInt(dateStr.slice(0, 4), 10) || new Date().getFullYear();
  const phase = getTaxRegimePhase(dateStr);
  const avisos: string[] = [];
  let regraBloqueada = false;
  let motivoBloqueio: string | undefined;

  const ncmSemPontuacao = (ncmClean || '').replace(/\D/g, '');
  const ncmSujeitoIS = IMPOSTO_SELETIVO_NCM_PREFIXES.some(
    (prefix) => ncmSemPontuacao.startsWith(prefix)
  );

  // 1. Apuração CBS
  let cbsVigente = false;
  let cbsAliquota = 0;
  let cbsModo: 'NAO_APLICAVEL' | 'TESTE_COMPENSAVEL' | 'PLENO' = 'NAO_APLICAVEL';
  let cbsDescricao = '';
  let cbsIsProjecao = false;

  if (year <= 2025) {
    cbsVigente = false;
    cbsAliquota = 0;
    cbsModo = 'NAO_APLICAVEL';
    cbsDescricao = 'CBS não existente nesta data (regime tradicional vigente).';
  } else if (year === 2026) {
    cbsVigente = true;
    cbsAliquota = 0.9;
    cbsModo = 'TESTE_COMPENSAVEL';
    cbsDescricao = 'CBS Fase de Teste (0,9% recolhido e 100% dedutível do PIS/COFINS).';
  } else if (year >= 2027) {
    cbsVigente = true;
    cbsAliquota = 8.8; // Projeção oficial de referência
    cbsModo = 'PLENO';
    cbsDescricao = 'CBS Plena Federal em vigor (substitui PIS e COFINS).';
    if (year >= 2027 && new Date().getFullYear() < 2027) {
      cbsIsProjecao = true;
    }
  }

  // 2. Apuração IBS
  let ibsVigente = false;
  let ibsAliquotaTotal = 0;
  let ibsAliquotaEst = 0;
  let ibsAliquotaMun = 0;
  let ibsModo: 'NAO_APLICAVEL' | 'TESTE_RESIDUAL' | 'TRANSICAO_GRADUAL' | 'PLENO' = 'NAO_APLICAVEL';
  let ibsFatorTransicao = 0;
  let ibsDescricao = '';
  let ibsIsProjecao = false;

  if (year <= 2025) {
    ibsVigente = false;
    ibsAliquotaTotal = 0;
    ibsModo = 'NAO_APLICAVEL';
    ibsDescricao = 'IBS não existente nesta data (ICMS/ISS vigentes integralmente).';
  } else if (year === 2026) {
    ibsVigente = true;
    ibsAliquotaTotal = 0.1;
    ibsAliquotaEst = 0.05;
    ibsAliquotaMun = 0.05;
    ibsModo = 'TESTE_RESIDUAL';
    ibsDescricao = 'IBS Fase de Teste (0,1% recolhido pela União e dedutível do PIS/COFINS).';
  } else if (year >= 2027 && year <= 2028) {
    ibsVigente = true;
    ibsAliquotaTotal = 0.1;
    ibsAliquotaEst = 0.05;
    ibsAliquotaMun = 0.05;
    ibsModo = 'TESTE_RESIDUAL';
    ibsDescricao = 'IBS Fase de Teste Residual de 0,1% mantido durante 2027 e 2028.';
  } else if (year >= 2029 && year <= 2032) {
    ibsVigente = true;
    ibsModo = 'TRANSICAO_GRADUAL';
    // Escalonamento oficial (Art. 128 ADCT):
    // 2029: 10% do IBS
    // 2030: 20% do IBS
    // 2031: 30% do IBS
    // 2032: 40% do IBS
    const step = year - 2028; // 1, 2, 3, 4
    ibsFatorTransicao = step * 0.10;
    ibsAliquotaTotal = Math.round(17.7 * ibsFatorTransicao * 100) / 100;
    ibsAliquotaEst = Math.round(15.0 * ibsFatorTransicao * 100) / 100;
    ibsAliquotaMun = Math.round(2.7 * ibsFatorTransicao * 100) / 100;
    ibsDescricao = `IBS Transição Gradual Subnacional: ${Math.round(ibsFatorTransicao * 100)}% da referência (${ibsAliquotaTotal}% total).`;
    ibsIsProjecao = true;
  } else {
    // 2033 em diante
    ibsVigente = true;
    ibsAliquotaTotal = 17.7;
    ibsAliquotaEst = 15.0;
    ibsAliquotaMun = 2.7;
    ibsModo = 'PLENO';
    ibsFatorTransicao = 1.0;
    ibsDescricao = 'IBS Pleno Subnacional em vigor (ICMS e ISS 100% extintos).';
    ibsIsProjecao = true;
  }

  // 3. PIS e COFINS
  let pisVigente = true;
  let pisExtinto = false;
  let cofinsVigente = true;
  let cofinsExtinto = false;
  let pisDescricao = '';
  let cofinsDescricao = '';

  if (year >= 2027) {
    pisVigente = false;
    pisExtinto = true;
    cofinsVigente = false;
    cofinsExtinto = true;
    pisDescricao = 'PIS EXTINTO em 31/12/2026 pela EC 132/2023. Alíquota 0%.';
    cofinsDescricao = 'COFINS EXTINTA em 31/12/2026 pela EC 132/2023. Alíquota 0%.';
  } else if (year === 2026) {
    pisVigente = true;
    cofinsVigente = true;
    pisDescricao = 'PIS vigente com dedução autorizada do valor de CBS teste recolhido.';
    cofinsDescricao = 'COFINS vigente com dedução autorizada do valor de IBS teste recolhido.';
  } else {
    pisVigente = true;
    cofinsVigente = true;
    pisDescricao = 'PIS vigente em apuração padrão.';
    cofinsDescricao = 'COFINS vigente em apuração padrão.';
  }

  // 4. ICMS e ISS (Fator de Redução na Transição)
  let icmsVigente = true;
  let icmsExtinto = false;
  let icmsFatorReducao = 1.0;
  let icmsDescricao = '';

  let issVigente = true;
  let issExtinto = false;
  let issFatorReducao = 1.0;
  let issDescricao = '';

  if (year <= 2028) {
    icmsFatorReducao = 1.0;
    issFatorReducao = 1.0;
    icmsDescricao = 'ICMS 100% vigente com regras estaduais tradicionais.';
    issDescricao = 'ISS 100% vigente com regras municipais tradicionais.';
  } else if (year >= 2029 && year <= 2032) {
    // 2029: 90%; 2030: 80%; 2031: 70%; 2032: 60%
    const step = year - 2028;
    icmsFatorReducao = Math.round((1.0 - step * 0.10) * 100) / 100;
    issFatorReducao = icmsFatorReducao;
    icmsDescricao = `ICMS em transição gradual: cobra ${Math.round(icmsFatorReducao * 100)}% da alíquota estadual nominal.`;
    issDescricao = `ISS em transição gradual: cobra ${Math.round(issFatorReducao * 100)}% da alíquota municipal nominal.`;
  } else {
    // 2033+
    icmsVigente = false;
    icmsExtinto = true;
    icmsFatorReducao = 0;
    issVigente = false;
    issExtinto = true;
    issFatorReducao = 0;
    icmsDescricao = 'ICMS EXTINTO DEFINITIVAMENTE pela EC 132/2023.';
    issDescricao = 'ISS EXTINTO DEFINITIVAMENTE pela EC 132/2023.';
  }

  // 5. IPI
  let ipiVigente = true;
  let ipiAliquotaZeroGeral = false;
  let ipiDescricao = '';

  if (year <= 2026) {
    ipiVigente = true;
    ipiAliquotaZeroGeral = false;
    ipiDescricao = 'IPI cobrado conforme Tabela TIPI / Decreto 11.158/2022.';
  } else {
    // 2027 em diante
    ipiVigente = isConcorrenteZfm;
    ipiAliquotaZeroGeral = !isConcorrenteZfm;
    ipiDescricao = isConcorrenteZfm
      ? 'IPI mantido para preservar a competitividade da Zona Franca de Manaus (Art. 126 ADCT).'
      : 'IPI com alíquota reduzida a zero para produtos que não concorram com a ZFM.';
  }

  // 6. Imposto Seletivo (IS)
  let isVigente = false;
  let isAplicavelAoNcm = false;
  let isAliquotaSugerida = 0;
  let isDescricao = '';

  if (year < 2027) {
    isVigente = false;
    isAplicavelAoNcm = false;
    isAliquotaSugerida = 0;
    isDescricao = 'Imposto Seletivo NÃO aplicável antes de 2027.';
  } else {
    isVigente = true;
    isAplicavelAoNcm = ncmSujeitoIS;
    if (isAplicavelAoNcm) {
      isAliquotaSugerida = 10.0; // Estimativa média para bens seletivos sujeitos à lei complementar
      isDescricao = `Produto sujeito ao Imposto Seletivo (Art. 153, VIII da CF/88) por enquadramento de NCM [${ncmSemPontuacao}].`;
    } else {
      isAliquotaSugerida = 0;
      isDescricao = 'Produto não enquadrado nas hipóteses constitucionais de incidência do Imposto Seletivo.';
    }
  }

  // Verificação de segurança: Data inválida ou futura sem regulamentação
  if (year > 2035) {
    regraBloqueada = true;
    motivoBloqueio = 'Data da operação superior a 2035 está fora do horizonte de projeção tributária.';
    avisos.push('Atenção: data futura requer confirmação expressa da legislação.');
  }

  return {
    operationDate: dateStr,
    phase,
    year,
    cbs: {
      vigente: cbsVigente,
      aliquota: cbsAliquota,
      modo: cbsModo,
      descricao: cbsDescricao,
      isProjecaoFutura: cbsIsProjecao,
    },
    ibs: {
      vigente: ibsVigente,
      aliquotaTotal: ibsAliquotaTotal,
      aliquotaEstadual: ibsAliquotaEst,
      aliquotaMunicipal: ibsAliquotaMun,
      modo: ibsModo,
      fatorTransicaoIbs: ibsFatorTransicao,
      descricao: ibsDescricao,
      isProjecaoFutura: ibsIsProjecao,
    },
    pis: {
      vigente: pisVigente,
      extinto: pisExtinto,
      aliquotaPadraoPresumido: pisExtinto ? 0 : 0.65,
      aliquotaPadraoReal: pisExtinto ? 0 : 1.65,
      descricao: pisDescricao,
    },
    cofins: {
      vigente: cofinsVigente,
      extinto: cofinsExtinto,
      aliquotaPadraoPresumido: cofinsExtinto ? 0 : 3.0,
      aliquotaPadraoReal: cofinsExtinto ? 0 : 7.6,
      descricao: cofinsDescricao,
    },
    icms: {
      vigente: icmsVigente,
      extinto: icmsExtinto,
      fatorReducaoTransicao: icmsFatorReducao,
      descricao: icmsDescricao,
    },
    iss: {
      vigente: issVigente,
      extinto: issExtinto,
      fatorReducaoTransicao: issFatorReducao,
      descricao: issDescricao,
    },
    ipi: {
      vigente: ipiVigente,
      aliquotaZeroGeral: ipiAliquotaZeroGeral,
      descricao: ipiDescricao,
    },
    is: {
      vigente: isVigente,
      aplicavelAoNcm: isAplicavelAoNcm,
      aliquotaSugerida: isAliquotaSugerida,
      descricao: isDescricao,
    },
    seguranca: {
      regraBloqueada,
      motivoBloqueio,
      avisos,
    },
  };
}

export type AlertUrgencyLevel =
  | 'URGENTE_7D'       // 🔴 7 dias
  | 'NECESSARIA_15D'   // 🟠 15 dias
  | 'RECOMENDADA_30D'  // 🟡 30 dias
  | 'ATENCAO_60D'      // 🔵 60 dias
  | 'PLANEJAMENTO_90D' // 🟢 90 dias
  | 'VIGENTE_HOJE'     // 🔴 Entrou em vigor hoje
  | 'EXPIRADA'         // 🔴 Regra já expirou
  | 'OK';

export interface VigenciaAlertItem {
  id: string;
  tipo: 'PROXIMA_VIRADA_LEGAL' | 'REGRA_EXPIRANDO' | 'REGRA_FUTURA' | 'REGRA_EXPIRADA';
  urgencia: AlertUrgencyLevel;
  titulo: string;
  mensagem: string;
  dataEvento: string;
  diasRestantes: number;
  acaoRecomendada: string;
}

/**
 * Motor de Alertas de Vigência: calcula com base na data de referência quantos dias faltam para a virada de regras.
 */
export function calculateVigenciaAlerts(
  currentDateStr?: string,
  regrasCadastradas?: Array<{ id: string; nome: string; vigencia: { validFrom: string; validTo?: string } }>
): VigenciaAlertItem[] {
  const dateStr = currentDateStr || new Date().toISOString().split('T')[0];
  const currentDate = new Date(dateStr + 'T00:00:00');
  const alerts: VigenciaAlertItem[] = [];

  // 1. Viradas de Fases Constitucionais (Datas fixas na EC 132/23)
  const datasConstitucionais = [
    {
      data: '2027-01-01',
      titulo: 'Extinção do PIS/COFINS e Início da CBS Plena',
      descricao:
        'A partir de 01/01/2027, PIS e COFINS deixam de existir. A CBS federal passa a ser cobrada integralmente e o IPI é zerado (exceto ZFM).',
    },
    {
      data: '2029-01-01',
      titulo: 'Início da Transição Gradual ICMS/ISS -> IBS',
      descricao:
        'A partir de 01/01/2029, o ICMS e ISS serão reduzidos em 10% e o IBS iniciará sua cobrança gradual a 10% da alíquota de referência.',
    },
    {
      data: '2033-01-01',
      titulo: 'Conclusão da Reforma e Extinção Total de ICMS e ISS',
      descricao:
        'A partir de 01/01/2033, ICMS e ISS deixam de existir definitivamente. O IBS e a CBS tornam-se o único sistema de tributação sobre o consumo.',
    },
  ];

  datasConstitucionais.forEach((dc) => {
    const targetDate = new Date(dc.data + 'T00:00:00');
    const diffTime = targetDate.getTime() - currentDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > 0 && diffDays <= 90) {
      let urgencia: AlertUrgencyLevel = 'PLANEJAMENTO_90D';
      if (diffDays <= 7) urgencia = 'URGENTE_7D';
      else if (diffDays <= 15) urgencia = 'NECESSARIA_15D';
      else if (diffDays <= 30) urgencia = 'RECOMENDADA_30D';
      else if (diffDays <= 60) urgencia = 'ATENCAO_60D';

      alerts.push({
        id: `ALERT-CONST-${dc.data}`,
        tipo: 'PROXIMA_VIRADA_LEGAL',
        urgencia,
        titulo: `Nova Fase Tributária em ${diffDays} dias: ${dc.titulo}`,
        mensagem: dc.descricao,
        dataEvento: dc.data,
        diasRestantes: diffDays,
        acaoRecomendada:
          'Verifique as regras fiscais do sistema e revise a tabela de precificação antes da data de vigência.',
      });
    } else if (diffDays === 0) {
      alerts.push({
        id: `ALERT-CONST-${dc.data}-HOJE`,
        tipo: 'PROXIMA_VIRADA_LEGAL',
        urgencia: 'VIGENTE_HOJE',
        titulo: `Atenção: A nova fase tributária '${dc.titulo}' entra em vigor HOJE!`,
        mensagem: dc.descricao,
        dataEvento: dc.data,
        diasRestantes: 0,
        acaoRecomendada: 'O sistema já está aplicando as novas alíquotas oficiais desta fase.',
      });
    }
  });

  // 2. Alertas de regras cadastradas pelo usuário
  if (regrasCadastradas && regrasCadastradas.length > 0) {
    regrasCadastradas.forEach((regra) => {
      const validTo = regra.validTo || (regra.vigencia && regra.vigencia.validTo);
      const validFrom = regra.validFrom || (regra.vigencia && regra.vigencia.validFrom);

      // Verifica se a regra já expirou ou está próxima de expirar
      if (validTo) {
        const toDate = new Date(validTo + 'T00:00:00');
        const diffTime = toDate.getTime() - currentDate.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays < 0) {
          alerts.push({
            id: `ALERT-EXPIRADA-${regra.id}`,
            tipo: 'REGRA_EXPIRADA',
            urgencia: 'EXPIRADA',
            titulo: `Regra Fiscal Expirada: ${regra.nome}`,
            mensagem: `A regra ${regra.id} expirou em ${validTo}. Operações atuais não podem utilizá-la silenciosamente.`,
            dataEvento: validTo,
            diasRestantes: diffDays,
            acaoRecomendada: 'Atualize ou estenda a vigência da regra ou cadastre uma nova para o período atual.',
          });
        } else if (diffDays <= 30) {
          alerts.push({
            id: `ALERT-EXPIRANDO-${regra.id}`,
            tipo: 'REGRA_EXPIRANDO',
            urgencia: diffDays <= 7 ? 'URGENTE_7D' : diffDays <= 15 ? 'NECESSARIA_15D' : 'RECOMENDADA_30D',
            titulo: `Regra com término próximo (${diffDays} dias): ${regra.nome}`,
            mensagem: `A regra cadastrada ${regra.id} vencerá em ${validTo}.`,
            dataEvento: validTo,
            diasRestantes: diffDays,
            acaoRecomendada: 'Prepare a atualização da regra para garantir a continuidade fiscal.',
          });
        }
      }

      // Verifica se a regra é futura
      if (validFrom) {
        const fromDate = new Date(validFrom + 'T00:00:00');
        const diffTime = fromDate.getTime() - currentDate.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays > 0 && diffDays <= 30) {
          alerts.push({
            id: `ALERT-FUTURA-${regra.id}`,
            tipo: 'REGRA_FUTURA',
            urgencia: diffDays <= 7 ? 'URGENTE_7D' : 'RECOMENDADA_30D',
            titulo: `Regra futura programada (${diffDays} dias): ${regra.nome}`,
            mensagem: `A regra ${regra.id} entrará em vigor em ${validFrom}. O sistema não a aplicará antes dessa data.`,
            dataEvento: validFrom,
            diasRestantes: diffDays,
            acaoRecomendada: 'Revise os parâmetros cadastrados para garantir que estejam corretos quando ativados.',
          });
        }
      }
    });
  }

  return alerts;
}
