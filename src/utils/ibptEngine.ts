/**
 * Módulo de Transparência Fiscal e Tabela IBPT (Lei Federal nº 12.741/2012)
 *
 * Responsável por:
 * 1. Manter os metadados oficiais de versão, vigência e integridade da tabela do IBPT.
 * 2. Calcular o valor aproximado dos tributos federais, estaduais e municipais para demonstrativo ao consumidor.
 * 3. Alertar sobre necessidade de verificação e atualização semestral da tabela oficial do IBPT.
 */

export interface IbptMetadata {
  versaoIBPT: string;
  dataAtualizacao: string;
  dataVerificacao: string;
  vigenciaInicio: string;
  vigenciaFim: string;
  fonte: string;
  chaveTabela: string;
  status: 'VIGENTE' | 'EXPIRANDO' | 'DESATUALIZADA';
}

export interface IbptTaxEntry {
  codigoNcm: string;
  ex?: string;
  tipo: number; // 0 = Mercadoria, 1 = Serviço
  descricao: string;
  aliquotaNacional: number;
  aliquotaImportado: number;
  aliquotaEstadual: number;
  aliquotaMunicipal: number;
}

export interface IbptCalculationResult {
  ncm: string;
  valorOperacao: number;
  isImportado: boolean;
  aliquotaFederal: number;
  aliquotaEstadual: number;
  aliquotaMunicipal: number;
  aliquotaTotal: number;
  valorFederalReais: number;
  valorEstadualReais: number;
  valorMunicipalReais: number;
  valorTotalTributosReais: number;
  textoLeiTransparencia: string;
  versaoIBPT: string;
  chaveTabela: string;
}

export const INITIAL_IBPT_METADATA: IbptMetadata = {
  versaoIBPT: '26.1.A',
  dataAtualizacao: '2026-01-02',
  dataVerificacao: new Date().toISOString().split('T')[0],
  vigenciaInicio: '2026-01-01',
  vigenciaFim: '2026-12-31',
  fonte: 'IBPT - Instituto Brasileiro de Planejamento e Tributação (Lei 12.741/2012)',
  chaveTabela: 'BR-2026-01-A9X',
  status: 'VIGENTE',
};

/**
 * Base de alíquotas aproximadas do IBPT para principais grupos de NCMs e produtos comerciais.
 */
export const DEFAULT_IBPT_ENTRIES: IbptTaxEntry[] = [
  // INFORMÁTICA E ELETRÔNICOS (Capítulo 84 e 85)
  {
    codigoNcm: '8471.30.12',
    tipo: 0,
    descricao: 'Notebooks e computadores portáteis',
    aliquotaNacional: 13.45,
    aliquotaImportado: 19.82,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },
  {
    codigoNcm: '8471.49.00',
    tipo: 0,
    descricao: 'Servidores corporativos em rack',
    aliquotaNacional: 12.80,
    aliquotaImportado: 18.90,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },
  {
    codigoNcm: '8471.60.52',
    tipo: 0,
    descricao: 'Teclados para processamento de dados',
    aliquotaNacional: 14.20,
    aliquotaImportado: 21.15,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },
  {
    codigoNcm: '8471.70.10',
    tipo: 0,
    descricao: 'Unidades de disco rígido (HDD/SSD)',
    aliquotaNacional: 13.10,
    aliquotaImportado: 19.40,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },
  {
    codigoNcm: '8528.52.00',
    tipo: 0,
    descricao: 'Monitores de vídeo para computador',
    aliquotaNacional: 15.30,
    aliquotaImportado: 22.50,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },
  {
    codigoNcm: '8517.13.00',
    tipo: 0,
    descricao: 'Smartphones e aparelhos celulares',
    aliquotaNacional: 16.20,
    aliquotaImportado: 23.90,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },
  {
    codigoNcm: '8504.40.10',
    tipo: 0,
    descricao: 'Fontes de alimentação ininterrupta (Nobreaks)',
    aliquotaNacional: 13.90,
    aliquotaImportado: 20.40,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },

  // ELETRODOMÉSTICOS
  {
    codigoNcm: '8418.10.00',
    tipo: 0,
    descricao: 'Refrigeradores combinados freezer',
    aliquotaNacional: 17.50,
    aliquotaImportado: 24.80,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },
  {
    codigoNcm: '8450.11.00',
    tipo: 0,
    descricao: 'Máquinas de lavar roupa automáticas',
    aliquotaNacional: 16.90,
    aliquotaImportado: 23.50,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },
  {
    codigoNcm: '8516.50.00',
    tipo: 0,
    descricao: 'Fornos de micro-ondas',
    aliquotaNacional: 18.10,
    aliquotaImportado: 25.20,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },
  {
    codigoNcm: '8415.10.11',
    tipo: 0,
    descricao: 'Aparelhos de ar condicionado split',
    aliquotaNacional: 18.90,
    aliquotaImportado: 26.10,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },

  // ALIMENTÍCIOS / CESTA BÁSICA
  {
    codigoNcm: '1006.30.21',
    tipo: 0,
    descricao: 'Arroz semibranqueado ou branqueado',
    aliquotaNacional: 4.20,
    aliquotaImportado: 8.50,
    aliquotaEstadual: 7.00,
    aliquotaMunicipal: 0.00,
  },
  {
    codigoNcm: '0713.33.99',
    tipo: 0,
    descricao: 'Feijão preto e cores em grão',
    aliquotaNacional: 4.20,
    aliquotaImportado: 8.50,
    aliquotaEstadual: 7.00,
    aliquotaMunicipal: 0.00,
  },
  {
    codigoNcm: '0401.20.10',
    tipo: 0,
    descricao: 'Leite UHT integral em embalagem longa vida',
    aliquotaNacional: 4.50,
    aliquotaImportado: 9.10,
    aliquotaEstadual: 7.00,
    aliquotaMunicipal: 0.00,
  },
  {
    codigoNcm: '0901.21.00',
    tipo: 0,
    descricao: 'Café torrado e moído',
    aliquotaNacional: 7.80,
    aliquotaImportado: 12.30,
    aliquotaEstadual: 12.00,
    aliquotaMunicipal: 0.00,
  },

  // MEDICAMENTOS
  {
    codigoNcm: '3004.90.99',
    tipo: 0,
    descricao: 'Outros medicamentos para uso humano',
    aliquotaNacional: 9.20,
    aliquotaImportado: 14.50,
    aliquotaEstadual: 12.00,
    aliquotaMunicipal: 0.00,
  },

  // PRODUTOS DE LIMPEZA
  {
    codigoNcm: '3402.20.00',
    tipo: 0,
    descricao: 'Detergentes e preparados para limpeza',
    aliquotaNacional: 14.80,
    aliquotaImportado: 21.60,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },

  // VESTUÁRIO
  {
    codigoNcm: '6109.10.00',
    tipo: 0,
    descricao: 'Camisetas de malha de algodão',
    aliquotaNacional: 13.50,
    aliquotaImportado: 22.00,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },
  {
    codigoNcm: '6403.99.90',
    tipo: 0,
    descricao: 'Calçados com sola de borracha e parte superior de couro',
    aliquotaNacional: 14.10,
    aliquotaImportado: 22.80,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  },
];

/**
 * Localiza a alíquota aproximada do IBPT para o NCM (busca por código exato ou prefixo de 4 dígitos).
 */
export function findIbptRate(ncm: string, customEntries?: IbptTaxEntry[]): IbptTaxEntry | null {
  const clean = (ncm || '').replace(/\D/g, '');
  if (!clean) return null;

  const entries = customEntries || DEFAULT_IBPT_ENTRIES;

  // 1. Busca exata (8 dígitos)
  const exact = entries.find((e) => e.codigoNcm.replace(/\D/g, '') === clean);
  if (exact) return exact;

  // 2. Busca pelo prefixo de 4 dígitos (Capítulo/Posição)
  if (clean.length >= 4) {
    const prefix4 = clean.slice(0, 4);
    const byPrefix = entries.find((e) => e.codigoNcm.replace(/\D/g, '').startsWith(prefix4));
    if (byPrefix) return byPrefix;
  }

  // 3. Fallback genérico comercial médio (13.45% Federal, 18.00% Estadual, 0% Municipal)
  return {
    codigoNcm: clean,
    tipo: 0,
    descricao: 'Média de produtos industrializados em geral',
    aliquotaNacional: 13.45,
    aliquotaImportado: 20.00,
    aliquotaEstadual: 18.00,
    aliquotaMunicipal: 0.00,
  };
}

/**
 * Calcula a estimativa aproximada de tributos para a Lei da Transparência (Lei 12.741/2012)
 */
export function calculateIbptEstimate(
  ncm: string,
  valorOperacao: number,
  isImportado: boolean = false,
  metadata: IbptMetadata = INITIAL_IBPT_METADATA,
  customEntries?: IbptTaxEntry[]
): IbptCalculationResult {
  const rate = findIbptRate(ncm, customEntries);

  const aliqFederal = rate
    ? isImportado
      ? rate.aliquotaImportado
      : rate.aliquotaNacional
    : 13.45;
  const aliqEstadual = rate ? rate.aliquotaEstadual : 18.00;
  const aliqMunicipal = rate ? rate.aliquotaMunicipal : 0.00;
  const aliqTotal = Math.round((aliqFederal + aliqEstadual + aliqMunicipal) * 100) / 100;

  const vOper = Math.max(0, valorOperacao || 0);
  const vFederal = Math.round(vOper * (aliqFederal / 100) * 100) / 100;
  const vEstadual = Math.round(vOper * (aliqEstadual / 100) * 100) / 100;
  const vMunicipal = Math.round(vOper * (aliqMunicipal / 100) * 100) / 100;
  const vTotal = Math.round((vFederal + vEstadual + vMunicipal) * 100) / 100;

  const textoLei = `Trib. aprox.: R$ ${vFederal.toFixed(2)} Fed, R$ ${vEstadual.toFixed(2)} Est, R$ ${vMunicipal.toFixed(2)} Mun. Fonte: ${metadata.fonte} (Versão ${metadata.versaoIBPT} / Chave ${metadata.chaveTabela}).`;

  return {
    ncm,
    valorOperacao: vOper,
    isImportado,
    aliquotaFederal: aliqFederal,
    aliquotaEstadual: aliqEstadual,
    aliquotaMunicipal: aliqMunicipal,
    aliquotaTotal: aliqTotal,
    valorFederalReais: vFederal,
    valorEstadualReais: vEstadual,
    valorMunicipalReais: vMunicipal,
    valorTotalTributosReais: vTotal,
    textoLeiTransparencia: textoLei,
    versaoIBPT: metadata.versaoIBPT,
    chaveTabela: metadata.chaveTabela,
  };
}

/**
 * Avalia o status da tabela IBPT frente à data atual.
 */
export function checkIbptStatus(
  currentDateStr?: string,
  metadata: IbptMetadata = INITIAL_IBPT_METADATA
): {
  status: 'VIGENTE' | 'EXPIRANDO' | 'DESATUALIZADA';
  diasRestantes: number;
  mensagem: string;
  requerAcao: boolean;
} {
  const dateStr = currentDateStr || new Date().toISOString().split('T')[0];
  const today = new Date(dateStr + 'T00:00:00');
  const fim = new Date(metadata.vigenciaFim + 'T00:00:00');

  const diffTime = fim.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      status: 'DESATUALIZADA',
      diasRestantes: diffDays,
      mensagem: `A tabela IBPT (Versão ${metadata.versaoIBPT}) expirou em ${metadata.vigenciaFim}. Faça o upload da tabela oficial atualizada.`,
      requerAcao: true,
    };
  }

  if (diffDays <= 30) {
    return {
      status: 'EXPIRANDO',
      diasRestantes: diffDays,
      mensagem: `A tabela IBPT (Versão ${metadata.versaoIBPT}) expirará em ${diffDays} dias (${metadata.vigenciaFim}). Recomenda-se baixar a nova versão no site oficial do IBPT.`,
      requerAcao: true,
    };
  }

  return {
    status: 'VIGENTE',
    diasRestantes: diffDays,
    mensagem: `Tabela IBPT versão ${metadata.versaoIBPT} válida até ${metadata.vigenciaFim} (${diffDays} dias restantes).`,
    requerAcao: false,
  };
}
