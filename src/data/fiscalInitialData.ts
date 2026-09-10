import {
  FiscalCompany,
  TaxRule,
  NcmEntry,
  CfopEntry,
  CestEntry,
  CstCsosnEntry,
  CClassTribEntry,
  UfTaxRateEntry,
  TaxAuditLog,
} from '../types';

export const INITIAL_COMPANY_CONFIG: FiscalCompany = {
  razaoSocial: '',
  nomeFantasia: '',
  cnpj: '',
  uf: 'SP',
  municipio: '',
  codigoMunicipioIbge: '',
  crt: '1',
  regimeTributario: 'SIMPLES_NACIONAL',
  contribuinteIcms: true,
  inscricaoEstadual: '',
  inscricaoMunicipal: '',
  tipoEstabelecimento: 'MATRIZ',
  atividadePrincipal: '',
  ambienteFiscal: 'HOMOLOGACAO',
};

export const INITIAL_TAX_RULES: TaxRule[] = [
  // 1. Regra para Informática / Eletrônicos em SP (Venda Interna)
  {
    id: 'REGRA-INFO-SP-INT',
    nome: 'Informática e Eletrônicos - Venda Interna SP',
    descricao: 'Tributação de computadores, periféricos e componentes na circulação interna em SP',
    status: 'ATIVO',
    prioridade: 2,
    fonte: 'REGRA_CONFIGURADA',
    dataCriacao: '2026-01-01',
    dataAlteracao: '2026-01-01',
    produto: {
      ncm: '8471',
      descricao: 'Máquinas de processamento de dados e unidades',
      origemMercadoria: '0',
    },
    operacao: {
      cfop: '5102',
      tipoOperacao: 'VENDA',
      finalidade: 'Comercialização / Consumo',
    },
    localizacao: {
      ufOrigem: 'SP',
      ufDestino: 'SP',
    },
    contribuinte: {
      regimeTributario: 'LUCRO_PRESUMIDO',
      crt: '3',
    },
    classificacao: {
      cst: '00',
      cClassTrib: '000001',
    },
    vigencia: {
      validFrom: '2026-01-01',
      validTo: '2026-12-31',
    },
    tributos: {
      icms: {
        aplicavel: true,
        aliquotaInterna: 18.0,
        cst: '00',
        baseCalculoReducaoPct: 0,
        observacoes: 'Alíquota interna padrão de SP (Lei Estadual 6.374/89)',
      },
      pis: {
        aplicavel: true,
        cst: '01',
        modalidade: 'Cumulativo / Não-cumulativo',
        aliquota: 0.65,
      },
      cofins: {
        aplicavel: true,
        cst: '01',
        modalidade: 'Cumulativo / Não-cumulativo',
        aliquota: 3.0,
      },
      ipi: {
        aplicavel: true,
        cst: '50',
        aliquota: 0.0,
        enquadramento: '999',
      },
      cbs: {
        aplicavel: true,
        cClassTrib: '000001',
        aliquota: 0.9,
        reducaoBasePct: 0,
        regime: 'PADRAO',
        observacoes: 'Alíquota oficial de teste de 0,9% compensável com PIS/COFINS (Art. 125 ADCT / EC 132/23)',
      },
      ibs: {
        aplicavel: true,
        cClassTrib: '000001',
        aliquotaEstadual: 0.05,
        aliquotaMunicipal: 0.05,
        aliquotaTotal: 0.1,
        reducaoBasePct: 0,
        regime: 'PADRAO',
        observacoes: 'Alíquota oficial de teste de 0,1% recolhida pela União e compensável (Art. 125 ADCT / EC 132/23)',
      },
      is: {
        aplicavel: false,
        aliquota: 0,
      },
    },
    legislacaoFonte: 'RICMS/SP Dec. 45.490/00 e EC 132/23 (Art. 125 ADCT)',
  },

  // 2. Regra Venda Interestadual Sudeste/Sul para Não Contribuinte (DIFAL) - Fase 2026
  {
    id: 'REGRA-INTEREST-DIFAL-RJ',
    nome: 'Venda Interestadual SP -> RJ Consumidor Final (2026)',
    descricao: 'Aplicação de alíquota interestadual de 12% com apuração de DIFAL para o RJ e CBS/IBS teste',
    status: 'ATIVO',
    prioridade: 2,
    fonte: 'REGRA_CONFIGURADA',
    dataCriacao: '2026-01-01',
    dataAlteracao: '2026-01-01',
    produto: {
      ncm: '8471',
    },
    operacao: {
      cfop: '6108',
      tipoOperacao: 'VENDA',
    },
    localizacao: {
      ufOrigem: 'SP',
      ufDestino: 'RJ',
    },
    contribuinte: {
      consumidorFinal: true,
      contribuinteIcms: false,
    },
    classificacao: {
      cst: '00',
    },
    vigencia: {
      validFrom: '2026-01-01',
      validTo: '2026-12-31',
    },
    tributos: {
      icms: {
        aplicavel: true,
        aliquotaInterestadual: 12.0,
        cst: '00',
      },
      difal: {
        aplicavel: true,
        aliquotaInterestadual: 12.0,
        aliquotaInternaDestino: 20.0,
        percentualPartilhaOrigem: 0,
        percentualPartilhaDestino: 100,
      },
      fcp: {
        aplicavel: true,
        aliquota: 2.0,
      },
      pis: {
        aplicavel: true,
        cst: '01',
        aliquota: 0.65,
      },
      cofins: {
        aplicavel: true,
        cst: '01',
        aliquota: 3.0,
      },
      cbs: {
        aplicavel: true,
        aliquota: 0.9,
      },
      ibs: {
        aplicavel: true,
        aliquotaTotal: 0.1,
      },
    },
    legislacaoFonte: 'Convênio ICMS 236/2021 e EC 132/23 (Art. 125 ADCT)',
  },

  // 3. Regra Cesta Básica Nacional (Alíquota Zero CBS/IBS + Isenção ICMS)
  {
    id: 'REGRA-CESTA-BASICA-NAC',
    nome: 'Cesta Básica Nacional - Alimentos Essenciais',
    descricao: 'Desoneração integral de tributos federais e subnacionais da cesta básica',
    status: 'ATIVO',
    prioridade: 3,
    fonte: 'LEGISLACAO',
    dataCriacao: '2026-01-01',
    dataAlteracao: '2026-01-01',
    produto: {
      ncm: '1006', // Arroz
      descricao: 'Arroz em grão e farinhas essenciais',
    },
    operacao: {
      tipoOperacao: 'VENDA',
    },
    localizacao: {
      ufOrigem: 'SP',
    },
    contribuinte: {},
    classificacao: {
      cst: '40', // Isenta
      cClassTrib: '000002',
    },
    vigencia: {
      validFrom: '2026-01-01',
      validTo: '2035-12-31',
    },
    tributos: {
      icms: {
        aplicavel: false,
        aliquotaInterna: 0,
        isento: true,
        cst: '40',
        observacoes: 'Isenção Cesta Básica do Estado',
      },
      pis: {
        aplicavel: false,
        cst: '06',
        aliquota: 0,
        isento: true,
      },
      cofins: {
        aplicavel: false,
        cst: '06',
        aliquota: 0,
        isento: true,
      },
      ipi: {
        aplicavel: false,
        aliquota: 0,
        isento: true,
      },
      cbs: {
        aplicavel: false,
        aliquota: 0,
        reducaoBasePct: 100,
        regime: 'ISENTO_CESTA',
        observacoes: 'Alíquota zero garantida pelo Art. 9º da EC 132/23',
      },
      ibs: {
        aplicavel: false,
        aliquotaTotal: 0,
        aliquotaEstadual: 0,
        aliquotaMunicipal: 0,
        reducaoBasePct: 100,
        regime: 'ISENTO_CESTA',
      },
      is: {
        aplicavel: false,
        aliquota: 0,
      },
    },
    legislacaoFonte: 'EC 132/23 Art. 9º, § 1º (Cesta Básica Nacional Alíquota Zero)',
  },

  // 4. Regra Medicamentos / Saúde (Redução de 60%)
  {
    id: 'REGRA-MEDICAMENTOS-REDUZ',
    nome: 'Medicamentos e Farmacêuticos - Redução de 60%',
    descricao: 'Regime diferenciado para produtos de saúde com redução de 60% nas alíquotas do IVA Dual',
    status: 'ATIVO',
    prioridade: 3,
    fonte: 'LEGISLACAO',
    dataCriacao: '2026-01-01',
    dataAlteracao: '2026-01-01',
    produto: {
      ncm: '3004',
      descricao: 'Medicamentos constituídos por produtos misturados ou não',
    },
    operacao: {
      tipoOperacao: 'VENDA',
    },
    localizacao: {
      ufOrigem: 'SP',
    },
    contribuinte: {},
    classificacao: {
      cst: '20',
      cClassTrib: '000003',
    },
    vigencia: {
      validFrom: '2026-01-01',
    },
    tributos: {
      icms: {
        aplicavel: true,
        aliquotaInterna: 12.0,
        cst: '20',
        baseCalculoReducaoPct: 33.33,
      },
      pis: {
        aplicavel: true,
        cst: '04', // Monofásico / Alíquota Zero
        aliquota: 0,
        monofasico: true,
      },
      cofins: {
        aplicavel: true,
        cst: '04',
        aliquota: 0,
        monofasico: true,
      },
      ipi: {
        aplicavel: false,
        aliquota: 0,
      },
      cbs: {
        aplicavel: true,
        aliquota: 0.36, // 0.90 * 0.40 (Redução de 60% sobre a alíquota teste de 0,9%)
        reducaoBasePct: 60.0,
        regime: 'REDUZIDO_60',
        observacoes: 'CBS teste de 0,9% com redução constitucional de 60% para medicamentos',
      },
      ibs: {
        aplicavel: true,
        aliquotaTotal: 0.04, // 0.10 * 0.40 (Redução de 60% sobre o IBS teste de 0,1%)
        aliquotaEstadual: 0.02,
        aliquotaMunicipal: 0.02,
        reducaoBasePct: 60.0,
        regime: 'REDUZIDO_60',
        observacoes: 'IBS teste de 0,1% com redução constitucional de 60%',
      },
      is: {
        aplicavel: false,
        aliquota: 0,
      },
    },
    legislacaoFonte: 'EC 132/23 Art. 9º, § 2º (Saúde Humana e Medicamentos) e Art. 125 ADCT',
  },

  // 5. Regra Bebidas Alcoólicas - Fase 2026
  {
    id: 'REGRA-BEBIDAS-SELETIVO',
    nome: 'Bebidas Alcoólicas - Circulação Interna SP (2026)',
    descricao: 'Tributação atual com ICMS 25% e alíquotas teste CBS/IBS (Imposto Seletivo entra apenas em 2027)',
    status: 'ATIVO',
    prioridade: 3,
    fonte: 'LEGISLACAO',
    dataCriacao: '2026-01-01',
    dataAlteracao: '2026-01-01',
    produto: {
      ncm: '2203',
      descricao: 'Cervejas de malte',
    },
    operacao: {
      tipoOperacao: 'VENDA',
    },
    localizacao: {
      ufOrigem: 'SP',
    },
    contribuinte: {},
    classificacao: {
      cst: '00',
    },
    vigencia: {
      validFrom: '2026-01-01',
      validTo: '2026-12-31',
    },
    tributos: {
      icms: {
        aplicavel: true,
        aliquotaInterna: 25.0,
        cst: '00',
      },
      fcp: {
        aplicavel: true,
        aliquota: 2.0,
      },
      pis: {
        aplicavel: true,
        aliquota: 1.65,
        cst: '01',
      },
      cofins: {
        aplicavel: true,
        aliquota: 7.6,
        cst: '01',
      },
      ipi: {
        aplicavel: true,
        aliquota: 6.0,
        cst: '50',
      },
      cbs: {
        aplicavel: true,
        aliquota: 0.9,
      },
      ibs: {
        aplicavel: true,
        aliquotaTotal: 0.1,
      },
      is: {
        aplicavel: false, // Em 2026 o Imposto Seletivo ainda não é cobrado
        aliquota: 0,
        observacoes: 'Imposto Seletivo entra em vigor apenas a partir de 01/01/2027',
      },
    },
    legislacaoFonte: 'RICMS/SP e EC 132/23 (Art. 125 ADCT)',
  },

  // 6. Regra ICMS-ST para Autopeças e Acessórios
  {
    id: 'REGRA-AUTOPECAS-ST',
    nome: 'Autopeças - Substituição Tributária (ICMS-ST)',
    descricao: 'Aplicação de MVA ajustada com retenção de ICMS por Substituição Tributária e CBS/IBS teste',
    status: 'ATIVO',
    prioridade: 2,
    fonte: 'REGRA_CONFIGURADA',
    dataCriacao: '2026-01-01',
    dataAlteracao: '2026-01-01',
    produto: {
      ncm: '8708',
      cest: '0100100',
      descricao: 'Partes e acessórios dos veículos automóveis',
    },
    operacao: {
      cfop: '5405',
      tipoOperacao: 'VENDA',
    },
    localizacao: {
      ufOrigem: 'SP',
      ufDestino: 'SP',
    },
    contribuinte: {},
    classificacao: {
      cst: '60', // ICMS cobrado anteriormente por substituição
    },
    vigencia: {
      validFrom: '2026-01-01',
      validTo: '2026-12-31',
    },
    tributos: {
      icms: {
        aplicavel: false,
        aliquotaInterna: 0,
        cst: '60',
        observacoes: 'ICMS retido por Substituição Tributária (já recolhido na cadeia)',
      },
      icmsSt: {
        aplicavel: true,
        mvaOriginal: 45.0,
        mvaAjustada: 45.0,
        aliquotaInternaDestino: 18.0,
        retencao: true,
      },
      pis: {
        aplicavel: true,
        aliquota: 0.65,
        cst: '01',
      },
      cofins: {
        aplicavel: true,
        aliquota: 3.0,
        cst: '01',
      },
      cbs: {
        aplicavel: true,
        aliquota: 0.9,
      },
      ibs: {
        aplicavel: true,
        aliquotaTotal: 0.1,
      },
    },
    legislacaoFonte: 'Convênio ICMS 142/2018 e EC 132/23 (Art. 125 ADCT)',
  },

  // 7. REGRA FUTURA PROGRAMADA (Vigência a partir de 01/01/2027) - CBS Plena e PIS/COFINS Extintos
  {
    id: 'REGRA-FUTURA-2027-INFO-SP',
    nome: '[FUTURA 2027] Informática SP - CBS Plena e Extinção PIS/COFINS',
    descricao: 'Regra programada para entrar em vigor em 01/01/2027. O sistema não a aplicará antes dessa data.',
    status: 'ATIVO',
    prioridade: 1,
    fonte: 'LEGISLACAO',
    dataCriacao: '2026-01-01',
    dataAlteracao: '2026-01-01',
    produto: {
      ncm: '8471',
      descricao: 'Máquinas de processamento de dados',
    },
    operacao: {
      tipoOperacao: 'VENDA',
    },
    localizacao: {
      ufOrigem: 'SP',
      ufDestino: 'SP',
    },
    contribuinte: {},
    classificacao: {
      cClassTrib: '000001',
    },
    vigencia: {
      validFrom: '2027-01-01',
      validTo: '2028-12-31',
    },
    tributos: {
      icms: {
        aplicavel: true,
        aliquotaInterna: 18.0,
      },
      pis: {
        aplicavel: false,
        aliquota: 0,
        observacoes: 'PIS extinto em 31/12/2026',
      },
      cofins: {
        aplicavel: false,
        aliquota: 0,
        observacoes: 'COFINS extinta em 31/12/2026',
      },
      ipi: {
        aplicavel: false,
        aliquota: 0,
        observacoes: 'IPI com alíquota zero para bens fora da ZFM',
      },
      cbs: {
        aplicavel: true,
        aliquota: 8.8,
        cClassTrib: '000001',
        observacoes: 'CBS plena federal em vigor',
      },
      ibs: {
        aplicavel: true,
        aliquotaTotal: 0.1,
        observacoes: 'IBS em fase residual de 0,1% em 2027 e 2028',
      },
      is: {
        aplicavel: false,
        aliquota: 0,
      },
    },
    legislacaoFonte: 'Art. 126 do ADCT da CF/88 (EC 132/2023)',
  },
];

export const INITIAL_NCMS: NcmEntry[] = [
  {
    codigo: '8471.30.12',
    descricao: 'Notebooks e computadores portáteis com peso inferior a 3,5 kg',
    unidadeTributavel: 'UN',
    cestPadrao: '2100100',
    tipi: '0%',
    classificacaoFiscal: 'Equipamentos de Informática',
    observacoes: 'Regime Geral do IVA Dual (CBS 8,8% + IBS 17,7% = 26,5%)',
    ativo: true,
    regrasVinculadasCount: 2,
  },
  {
    codigo: '8471.49.00',
    descricao: 'Servidores de rede e computadores corporativos em rack',
    unidadeTributavel: 'UN',
    cestPadrao: '2100200',
    tipi: '0%',
    classificacaoFiscal: 'Equipamentos de Informática',
    observacoes: 'Regime Geral padrão',
    ativo: true,
    regrasVinculadasCount: 1,
  },
  {
    codigo: '8471.60.52',
    descricao: 'Teclados para máquinas automáticas de processamento de dados',
    unidadeTributavel: 'UN',
    cestPadrao: '2100300',
    tipi: '0%',
    classificacaoFiscal: 'Periféricos e Acessórios',
    ativo: true,
    regrasVinculadasCount: 1,
  },
  {
    codigo: '8471.70.10',
    descricao: 'Unidades de disco rígido (HDD) e drives de estado sólido (SSD)',
    unidadeTributavel: 'UN',
    cestPadrao: '2100400',
    tipi: '0%',
    classificacaoFiscal: 'Dispositivos de Armazenamento',
    ativo: true,
    regrasVinculadasCount: 1,
  },
  {
    codigo: '8528.52.00',
    descricao: 'Monitores de vídeo LED/LCD com conexão direta a computador',
    unidadeTributavel: 'UN',
    cestPadrao: '2100500',
    tipi: '2%',
    classificacaoFiscal: 'Monitores e Displays',
    ativo: true,
    regrasVinculadasCount: 1,
  },
  {
    codigo: '8517.13.00',
    descricao: 'Smartphones e aparelhos telefônicos celulares 4G/5G',
    unidadeTributavel: 'UN',
    cestPadrao: '2105300',
    tipi: '0%',
    classificacaoFiscal: 'Telecomunicações',
    ativo: true,
    regrasVinculadasCount: 1,
  },
  {
    codigo: '1006.30.21',
    descricao: 'Arroz semibranqueado ou branqueado, mesmo polido ou brunido',
    unidadeTributavel: 'KG',
    cestPadrao: '1700100',
    tipi: '0%',
    classificacaoFiscal: 'Cesta Básica Nacional',
    observacoes: 'Isenção total de CBS e IBS (EC 132/23)',
    ativo: true,
    regrasVinculadasCount: 1,
  },
  {
    codigo: '0713.33.99',
    descricao: 'Feijão preto em grão da Cesta Básica Nacional',
    unidadeTributavel: 'KG',
    cestPadrao: '1700200',
    tipi: '0%',
    classificacaoFiscal: 'Cesta Básica Nacional',
    ativo: true,
    regrasVinculadasCount: 1,
  },
  {
    codigo: '0401.20.10',
    descricao: 'Leite integral pasteurizado ou UHT',
    unidadeTributavel: 'LT',
    cestPadrao: '1701500',
    tipi: '0%',
    classificacaoFiscal: 'Cesta Básica Nacional',
    ativo: true,
    regrasVinculadasCount: 1,
  },
  {
    codigo: '3004.90.99',
    descricao: 'Medicamentos dosados de uso humano essenciais',
    unidadeTributavel: 'CX',
    cestPadrao: '1300100',
    tipi: '0%',
    classificacaoFiscal: 'Saúde / Medicamentos',
    observacoes: 'Redução de 60% nas alíquotas do IVA Dual',
    ativo: true,
    regrasVinculadasCount: 1,
  },
  {
    codigo: '2203.00.00',
    descricao: 'Cervejas de malte em latas e garrafas',
    unidadeTributavel: 'LT',
    cestPadrao: '0300100',
    tipi: '6%',
    classificacaoFiscal: 'Bebidas Alcoólicas / Seletivo',
    observacoes: 'Incidência de ICMS + FCP + Imposto Seletivo',
    ativo: true,
    regrasVinculadasCount: 1,
  },
  {
    codigo: '8708.29.99',
    descricao: 'Outras partes e acessórios de carroçarias para veículos automotores',
    unidadeTributavel: 'UN',
    cestPadrao: '0100100',
    tipi: '5%',
    classificacaoFiscal: 'Autopeças',
    observacoes: 'Sujeito ao regime de Substituição Tributária (ICMS-ST)',
    ativo: true,
    regrasVinculadasCount: 1,
  },
];

export const INITIAL_CFOPS: CfopEntry[] = [
  {
    codigo: '5102',
    descricao: 'Venda de mercadoria adquirida ou recebida de terceiros',
    tipo: 'SAIDA',
    abrangencia: 'INTERNA',
    finalidade: 'Venda de mercadorias no mesmo estado da empresa',
    ativo: true,
  },
  {
    codigo: '6102',
    descricao: 'Venda de mercadoria adquirida ou recebida de terceiros para outro estado',
    tipo: 'SAIDA',
    abrangencia: 'INTERESTADUAL',
    finalidade: 'Venda interestadual para contribuinte',
    ativo: true,
  },
  {
    codigo: '6108',
    descricao: 'Venda de mercadoria adquirida de terceiros para não contribuinte (DIFAL)',
    tipo: 'SAIDA',
    abrangencia: 'INTERESTADUAL',
    finalidade: 'Venda interestadual para consumidor final não contribuinte',
    ativo: true,
  },
  {
    codigo: '5405',
    descricao: 'Venda de mercadoria adquirida ou recebida de terceiros sujeita ao regime de ST',
    tipo: 'SAIDA',
    abrangencia: 'INTERNA',
    finalidade: 'Venda interna na condição de substituído tributário',
    ativo: true,
  },
  {
    codigo: '6404',
    descricao: 'Venda de mercadoria sujeita ao regime de ST em operação interestadual',
    tipo: 'SAIDA',
    abrangencia: 'INTERESTADUAL',
    finalidade: 'Venda interestadual com ICMS retido anteriormente',
    ativo: true,
  },
  {
    codigo: '5101',
    descricao: 'Venda de produção do estabelecimento',
    tipo: 'SAIDA',
    abrangencia: 'INTERNA',
    finalidade: 'Venda de produtos fabricados ou industrializados na empresa',
    ativo: true,
  },
  {
    codigo: '6101',
    descricao: 'Venda de produção do estabelecimento para outro estado',
    tipo: 'SAIDA',
    abrangencia: 'INTERESTADUAL',
    finalidade: 'Venda interestadual de fabricação própria',
    ativo: true,
  },
  {
    codigo: '1102',
    descricao: 'Compra para comercialização',
    tipo: 'ENTRADA',
    abrangencia: 'INTERNA',
    finalidade: 'Entrada de mercadorias para revenda',
    ativo: true,
  },
  {
    codigo: '2102',
    descricao: 'Compra para comercialização em operação interestadual',
    tipo: 'ENTRADA',
    abrangencia: 'INTERESTADUAL',
    finalidade: 'Entrada interestadual para revenda',
    ativo: true,
  },
  {
    codigo: '5202',
    descricao: 'Devolução de compra para comercialização',
    tipo: 'SAIDA',
    abrangencia: 'INTERNA',
    finalidade: 'Devolução interna de mercadorias para fornecedor',
    ativo: true,
  },
  {
    codigo: '6202',
    descricao: 'Devolução de compra para comercialização interestadual',
    tipo: 'SAIDA',
    abrangencia: 'INTERESTADUAL',
    finalidade: 'Devolução interestadual para fornecedor',
    ativo: true,
  },
  {
    codigo: '5910',
    descricao: 'Remessa em bonificação, doação ou brinde',
    tipo: 'SAIDA',
    abrangencia: 'INTERNA',
    finalidade: 'Operações sem cobrança mercantil a título de bonificação',
    ativo: true,
  },
  {
    codigo: '5915',
    descricao: 'Remessa de mercadoria ou bem para conserto ou reparo',
    tipo: 'SAIDA',
    abrangencia: 'INTERNA',
    finalidade: 'Envio temporário com suspensão do imposto',
    ativo: true,
  },
];

export const INITIAL_CESTS: CestEntry[] = [
  {
    codigo: '2100100',
    ncm: '8471.30.12',
    descricao: 'Computadores portáteis com peso inferior a 3,5 kg',
    segmento: 'Produtos de Informática e Eletrônicos',
    ativo: true,
  },
  {
    codigo: '2105300',
    ncm: '8517.13.00',
    descricao: 'Telefones celulares e smartphones para redes celulares',
    segmento: 'Telecomunicações e Telefonia',
    ativo: true,
  },
  {
    codigo: '1700100',
    ncm: '1006.30.21',
    descricao: 'Arroz polido ou brunido em embalagem de até 5 kg',
    segmento: 'Produtos Alimentícios',
    ativo: true,
  },
  {
    codigo: '1300100',
    ncm: '3004.90.99',
    descricao: 'Medicamentos essenciais com registro na ANVISA',
    segmento: 'Medicamentos e Produtos Farmacêuticos',
    ativo: true,
  },
  {
    codigo: '0300100',
    ncm: '2203.00.00',
    descricao: 'Cervejas de malte em garrafas ou latas',
    segmento: 'Cervejas, Chopes e Refrigerantes',
    ativo: true,
  },
  {
    codigo: '0100100',
    ncm: '8708.29.99',
    descricao: 'Partes e peças de suspensão e freios para veículos automotores',
    segmento: 'Autopeças e Acessórios Automotivos',
    ativo: true,
  },
];

export const INITIAL_CST_CSOSN: CstCsosnEntry[] = [
  // CST ICMS (Regime Normal)
  { codigo: '00', descricao: 'Tributada integralmente', tipo: 'ICMS', regime: 'NORMAL', ativo: true },
  { codigo: '10', descricao: 'Tributada com cobrança do ICMS por substituição tributária (ST)', tipo: 'ICMS', regime: 'NORMAL', ativo: true },
  { codigo: '20', descricao: 'Com redução de base de cálculo', tipo: 'ICMS', regime: 'NORMAL', ativo: true },
  { codigo: '30', descricao: 'Isenta ou não tributada e com cobrança do ICMS por ST', tipo: 'ICMS', regime: 'NORMAL', ativo: true },
  { codigo: '40', descricao: 'Isenta de ICMS', tipo: 'ICMS', regime: 'NORMAL', ativo: true },
  { codigo: '41', descricao: 'Não tributada pelo ICMS', tipo: 'ICMS', regime: 'NORMAL', ativo: true },
  { codigo: '50', descricao: 'Suspensão da exigência do ICMS', tipo: 'ICMS', regime: 'NORMAL', ativo: true },
  { codigo: '51', descricao: 'Diferimento total ou parcial do recolhimento do ICMS', tipo: 'ICMS', regime: 'NORMAL', ativo: true },
  { codigo: '60', descricao: 'ICMS cobrado anteriormente por substituição tributária (substituído)', tipo: 'ICMS', regime: 'NORMAL', ativo: true },
  { codigo: '70', descricao: 'Com redução de base de cálculo e cobrança do ICMS por ST', tipo: 'ICMS', regime: 'NORMAL', ativo: true },
  { codigo: '90', descricao: 'Outras hipóteses de tributação do ICMS', tipo: 'ICMS', regime: 'NORMAL', ativo: true },

  // CSOSN (Simples Nacional)
  { codigo: '101', descricao: 'Tributada pelo Simples com permissão de crédito de ICMS', tipo: 'ICMS', regime: 'SIMPLES', ativo: true },
  { codigo: '102', descricao: 'Tributada pelo Simples sem permissão de crédito', tipo: 'ICMS', regime: 'SIMPLES', ativo: true },
  { codigo: '103', descricao: 'Isenção do ICMS no Simples Nacional para faixa de receita', tipo: 'ICMS', regime: 'SIMPLES', ativo: true },
  { codigo: '201', descricao: 'Tributada pelo Simples com permissão de crédito e com cobrança de ST', tipo: 'ICMS', regime: 'SIMPLES', ativo: true },
  { codigo: '202', descricao: 'Tributada pelo Simples sem permissão de crédito e com cobrança de ST', tipo: 'ICMS', regime: 'SIMPLES', ativo: true },
  { codigo: '500', descricao: 'ICMS cobrado anteriormente por ST ou antecipação tributária', tipo: 'ICMS', regime: 'SIMPLES', ativo: true },
  { codigo: '900', descricao: 'Outros enquadramentos no Simples Nacional', tipo: 'ICMS', regime: 'SIMPLES', ativo: true },

  // CST PIS e COFINS
  { codigo: '01', descricao: 'Operação tributável com alíquota básica', tipo: 'PIS', regime: 'NORMAL', ativo: true },
  { codigo: '02', descricao: 'Operação tributável com alíquota diferenciada', tipo: 'PIS', regime: 'NORMAL', ativo: true },
  { codigo: '04', descricao: 'Operação tributável monofásica (revenda a alíquota zero)', tipo: 'PIS', regime: 'NORMAL', ativo: true },
  { codigo: '06', descricao: 'Operação tributável a alíquota zero', tipo: 'PIS', regime: 'NORMAL', ativo: true },
  { codigo: '07', descricao: 'Operação isenta da contribuição', tipo: 'PIS', regime: 'NORMAL', ativo: true },
  { codigo: '08', descricao: 'Operação sem incidência da contribuição', tipo: 'PIS', regime: 'NORMAL', ativo: true },
  { codigo: '49', descricao: 'Outras operações de saída', tipo: 'PIS', regime: 'NORMAL', ativo: true },

  { codigo: '01', descricao: 'Operação tributável com alíquota básica', tipo: 'COFINS', regime: 'NORMAL', ativo: true },
  { codigo: '04', descricao: 'Operação tributável monofásica (revenda a alíquota zero)', tipo: 'COFINS', regime: 'NORMAL', ativo: true },
  { codigo: '06', descricao: 'Operação tributável a alíquota zero', tipo: 'COFINS', regime: 'NORMAL', ativo: true },

  // CST IPI
  { codigo: '00', descricao: 'Entrada com recuperação de crédito', tipo: 'IPI', regime: 'NORMAL', ativo: true },
  { codigo: '50', descricao: 'Saída tributada', tipo: 'IPI', regime: 'NORMAL', ativo: true },
  { codigo: '51', descricao: 'Saída tributável com alíquota zero', tipo: 'IPI', regime: 'NORMAL', ativo: true },
  { codigo: '52', descricao: 'Saída isenta', tipo: 'IPI', regime: 'NORMAL', ativo: true },
  { codigo: '53', descricao: 'Saída não-tributada', tipo: 'IPI', regime: 'NORMAL', ativo: true },
  { codigo: '55', descricao: 'Saída com suspensão', tipo: 'IPI', regime: 'NORMAL', ativo: true },
];

export const INITIAL_CCLASSTRIB: CClassTribEntry[] = [
  {
    codigo: '000001',
    descricao: 'Regime Geral do IVA Dual (Incidência Padrão sem redução)',
    cstRelacionado: '00',
    percentualReducao: 0,
    tipoTratamento: 'TRIBUTAÇÃO INTEGRAL',
    vigenciaInicio: '2026-01-01',
    observacao: 'Incidência das alíquotas de referência da CBS e do IBS',
    fonte: 'EC 132/2023 e PLP 68/2024',
  },
  {
    codigo: '000002',
    descricao: 'Cesta Básica Nacional (Alíquota Zero integral de CBS e IBS)',
    cstRelacionado: '40',
    percentualReducao: 100,
    tipoTratamento: 'ALÍQUOTA ZERO / ISENÇÃO',
    vigenciaInicio: '2026-01-01',
    observacao: 'Alimentos essenciais definidos em Lei Complementar',
    fonte: 'EC 132/2023 Art. 9º, § 1º',
  },
  {
    codigo: '000003',
    descricao: 'Regime Diferenciado da Saúde e Medicamentos (Redução de 60%)',
    cstRelacionado: '20',
    percentualReducao: 60,
    tipoTratamento: 'REDUÇÃO DE ALÍQUOTA',
    vigenciaInicio: '2026-01-01',
    observacao: 'A alíquota resultante corresponde a 40% da alíquota de referência',
    fonte: 'EC 132/2023 Art. 9º, § 2º',
  },
  {
    codigo: '000004',
    descricao: 'Serviços de Educação e Ensino (Redução de 60%)',
    cstRelacionado: '20',
    percentualReducao: 60,
    tipoTratamento: 'REDUÇÃO DE ALÍQUOTA',
    vigenciaInicio: '2026-01-01',
    observacao: 'Ensino regular pré-escolar, fundamental, médio e superior',
    fonte: 'EC 132/2023 Art. 9º, § 2º',
  },
  {
    codigo: '000005',
    descricao: 'Dispositivos de Acessibilidade e Cuidados Especiais (Isenção Total)',
    cstRelacionado: '40',
    percentualReducao: 100,
    tipoTratamento: 'ISENÇÃO / ALÍQUOTA ZERO',
    vigenciaInicio: '2026-01-01',
    observacao: 'Próteses, cadeiras de rodas e equipamentos para pessoas com deficiência',
    fonte: 'EC 132/2023 Art. 9º, § 3º',
  },
  {
    codigo: '000006',
    descricao: 'Bens Sujeitos ao Imposto Seletivo (Bens e Serviços Prejudiciais)',
    cstRelacionado: '00',
    percentualReducao: 0,
    tipoTratamento: 'SELETIVIDADE / EXTRAFISCAL',
    vigenciaInicio: '2027-01-01',
    observacao: 'Incidência de CBS, IBS e alíquota específica de Imposto Seletivo',
    fonte: 'EC 132/2023 Art. 153, VIII',
  },
];

// Matriz oficial de alíquotas internas e interestaduais por UF
export const INITIAL_UF_RATES: UfTaxRateEntry[] = [
  { id: 'SP-SP', ufOrigem: 'SP', ufDestino: 'SP', aliquotaInterna: 18.0, aliquotaInterestadual: 18.0, fcpPadrao: 0, vigenciaInicio: '2026-01-01', observacao: 'Alíquota padrão SP' },
  { id: 'SP-RJ', ufOrigem: 'SP', ufDestino: 'RJ', aliquotaInterna: 20.0, aliquotaInterestadual: 12.0, fcpPadrao: 2.0, vigenciaInicio: '2026-01-01', observacao: 'Interestadual Sul/Sudeste 12% + FCP RJ 2%' },
  { id: 'SP-MG', ufOrigem: 'SP', ufDestino: 'MG', aliquotaInterna: 18.0, aliquotaInterestadual: 12.0, fcpPadrao: 0, vigenciaInicio: '2026-01-01', observacao: 'Interestadual Sul/Sudeste 12%' },
  { id: 'SP-ES', ufOrigem: 'SP', ufDestino: 'ES', aliquotaInterna: 17.0, aliquotaInterestadual: 7.0, fcpPadrao: 0, vigenciaInicio: '2026-01-01', observacao: 'Interestadual para ES (Regra 7%)' },
  { id: 'SP-PR', ufOrigem: 'SP', ufDestino: 'PR', aliquotaInterna: 19.5, aliquotaInterestadual: 12.0, fcpPadrao: 0, vigenciaInicio: '2026-01-01', observacao: 'Interestadual Sul 12%' },
  { id: 'SP-SC', ufOrigem: 'SP', ufDestino: 'SC', aliquotaInterna: 17.0, aliquotaInterestadual: 12.0, fcpPadrao: 0, vigenciaInicio: '2026-01-01', observacao: 'Interestadual Sul 12%' },
  { id: 'SP-RS', ufOrigem: 'SP', ufDestino: 'RS', aliquotaInterna: 17.0, aliquotaInterestadual: 12.0, fcpPadrao: 0, vigenciaInicio: '2026-01-01', observacao: 'Interestadual Sul 12%' },
  { id: 'SP-BA', ufOrigem: 'SP', ufDestino: 'BA', aliquotaInterna: 20.5, aliquotaInterestadual: 7.0, fcpPadrao: 2.0, vigenciaInicio: '2026-01-01', observacao: 'Interestadual Nordeste 7% + FCP 2%' },
  { id: 'SP-PE', ufOrigem: 'SP', ufDestino: 'PE', aliquotaInterna: 20.5, aliquotaInterestadual: 7.0, fcpPadrao: 2.0, vigenciaInicio: '2026-01-01', observacao: 'Interestadual Nordeste 7%' },
  { id: 'SP-CE', ufOrigem: 'SP', ufDestino: 'CE', aliquotaInterna: 20.0, aliquotaInterestadual: 7.0, fcpPadrao: 2.0, vigenciaInicio: '2026-01-01', observacao: 'Interestadual Nordeste 7%' },
  { id: 'SP-GO', ufOrigem: 'SP', ufDestino: 'GO', aliquotaInterna: 19.0, aliquotaInterestadual: 7.0, fcpPadrao: 0, vigenciaInicio: '2026-01-01', observacao: 'Interestadual Centro-Oeste 7%' },
  { id: 'SP-DF', ufOrigem: 'SP', ufDestino: 'DF', aliquotaInterna: 20.0, aliquotaInterestadual: 7.0, fcpPadrao: 0, vigenciaInicio: '2026-01-01', observacao: 'Interestadual Centro-Oeste 7%' },
  { id: 'SP-AM', ufOrigem: 'SP', ufDestino: 'AM', aliquotaInterna: 20.0, aliquotaInterestadual: 7.0, fcpPadrao: 2.0, vigenciaInicio: '2026-01-01', observacao: 'Interestadual Norte 7%' },
  { id: 'SP-PA', ufOrigem: 'SP', ufDestino: 'PA', aliquotaInterna: 19.0, aliquotaInterestadual: 7.0, fcpPadrao: 0, vigenciaInicio: '2026-01-01', observacao: 'Interestadual Norte 7%' },
];

export const INITIAL_AUDIT_LOGS: TaxAuditLog[] = [
  {
    id: 'LOG-001',
    dataHora: '2026-01-01T08:00:00.000Z',
    usuario: 'Administrador Fiscal',
    regraId: 'REGRA-INFO-SP-INT',
    regraNome: 'Informática e Eletrônicos - Venda Interna SP',
    acao: 'CRIACAO',
    motivo: 'Carga inicial do motor fiscal com base na legislação paulista e EC 132/23',
    fonte: 'RICMS/SP e EC 132/23',
    vigencia: '2026-01-01 até 2033-12-31',
  },
  {
    id: 'LOG-002',
    dataHora: '2026-01-01T08:05:00.000Z',
    usuario: 'Administrador Fiscal',
    regraId: 'REGRA-CESTA-BASICA-NAC',
    regraNome: 'Cesta Básica Nacional - Alimentos Essenciais',
    acao: 'CRIACAO',
    motivo: 'Regulamentação da alíquota zero nos termos da Reforma Tributária do Consumo',
    fonte: 'EC 132/23 Art. 9º, § 1º',
    vigencia: '2026-01-01 até 2035-12-31',
  },
  {
    id: 'LOG-003',
    dataHora: '2026-01-01T08:10:00.000Z',
    usuario: 'Administrador Fiscal',
    regraId: 'REGRA-MEDICAMENTOS-REDUZ',
    regraNome: 'Medicamentos e Farmacêuticos - Redução de 60%',
    acao: 'CRIACAO',
    motivo: 'Aplicação da redução de alíquota para setor de saúde',
    fonte: 'EC 132/23 Art. 9º, § 2º',
    vigencia: '2026-01-01 em diante',
  },
];
