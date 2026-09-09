import { Customer, Supplier, AppUser, OrcamentoDetalhado, QuotationPrintConfig, Brand } from '../types';

export const DEFAULT_PRINT_CONFIG: QuotationPrintConfig = {
  margemSuperiorMm: 15,
  margemInferiorMm: 15,
  margemEsquerdaMm: 15,
  margemDireitaMm: 15,
  tamanhoFontePt: 10,
  exibirLogo: true,
  exibirCabecalho: true,
  exibirRodape: true,
  orientacao: 'RETRATO',
  numeroCopias: 1,
  paymentInQuotationEnabled: false,
};

export const INITIAL_CUSTOMERS: Customer[] = [];

export const INITIAL_SUPPLIERS: Supplier[] = [];

export const INITIAL_USERS: AppUser[] = [];

export const INITIAL_QUOTES_LIST: OrcamentoDetalhado[] = [];

export const INITIAL_BRANDS: Brand[] = [];
