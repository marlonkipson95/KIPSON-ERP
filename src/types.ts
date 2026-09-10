export type TipoOperacao = 'CADASTRO_PRODUTO' | 'SIMULACAO_PRECO' | 'ORCAMENTO' | 'RELATORIO_ESTOQUE';

export type ModoPrecificacao = 'MARGEM_ALVO' | 'PRECO_FIXO';

// --- ENUMS E TIPOS BASE DA LEGISLAÇÃO BRASILEIRA ---

export type OrigemMercadoria =
  | '0' // Nacional
  | '1' // Estrangeira - Importação direta
  | '2' // Estrangeira - Adquirida no mercado interno
  | '3' // Nacional, mercadoria ou bem com Conteúdo de Importação superior a 40%
  | '4' // Nacional, cuja produção tenha sido feita em conformidade com os processos produtivos básicos
  | '5' // Nacional, mercadoria ou bem com Conteúdo de Importação inferior ou igual a 40%
  | '6' // Estrangeira - Importação direta, sem similar nacional, constante em lista da CAMEX
  | '7' // Estrangeira - Adquirida no mercado interno, sem similar nacional, constante em lista da CAMEX
  | '8'; // Nacional, mercadoria ou bem com Conteúdo de Importação superior a 70%

export type TipoOperacaoFiscal =
  | 'VENDA'
  | 'COMPRA'
  | 'DEVOLUCAO'
  | 'TRANSFERENCIA'
  | 'BONIFICACAO'
  | 'REMESSA'
  | 'RETORNO'
  | 'INDUSTRIALIZACAO'
  | 'IMPORTACAO'
  | 'EXPORTACAO';

export type RegimeTributario = 'SIMPLES_NACIONAL' | 'LUCRO_PRESUMIDO' | 'LUCRO_REAL';

export type CRT =
  | '1' // Simples Nacional
  | '2' // Simples Nacional - excesso de sublimite da receita bruta
  | '3' // Regime Normal
  | '4'; // MEI - Microempreendedor Individual

export type TaxStatus =
  | 'REGRA_ENCONTRADA'
  | 'REGRA_PARCIAL'
  | 'PROJECAO'
  | 'NAO_CONFIGURADA'
  | 'DADO_INFORMADO_PELO_XML'
  | 'DIVERGENCIA_COM_XML';

export type TaxSourceType =
  | 'XML_NFE'
  | 'REGRA_CONFIGURADA'
  | 'TABELA_OFICIAL'
  | 'LEGISLACAO'
  | 'PROJECAO'
  | 'NAO_DETERMINADO';

// Empresa e Configuração Fiscal Central
export interface FiscalCompany {
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  uf: string;
  municipio: string;
  codigoMunicipioIbge: string;
  crt: CRT;
  regimeTributario: RegimeTributario;
  contribuinteIcms: boolean;
  inscricaoEstadual: string;
  ie?: string;
  inscricaoMunicipal: string;
  tipoEstabelecimento: 'MATRIZ' | 'FILIAL';
  atividadePrincipal: string;
  ambienteFiscal: 'PRODUCAO' | 'HOMOLOGACAO';
  // Dados complementares corporativos & impressão
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cep?: string;
  telefone?: string;
  email?: string;
  logoUrl?: string;
  paymentInQuotationEnabled?: boolean;
  printConfig?: QuotationPrintConfig;
}

// Log e Auditoria Fiscal
export interface TaxAuditLog {
  id: string;
  dataHora: string;
  usuario: string;
  regraId?: string;
  ruleId?: string;
  regraNome: string;
  acao: 'CRIACAO' | 'EDICAO' | 'INATIVACAO' | 'ENCERRAMENTO_VIGENCIA' | string;
  valorAnterior?: string;
  valorNovo?: string;
  motivo: string;
  fonte: string;
  vigencia: string;
  timestamp?: string;
  action?: string;
  user?: string;
  description?: string;
}

// Regra Tributária Cadastrada (Regras Tributárias)
export interface TaxRule {
  id: string;
  nome: string;
  descricao: string;
  status: 'ATIVO' | 'INATIVO';
  prioridade: number; // 1 (Mais específica) a 7 (Padrão)
  fonte: TaxSourceType;
  dataCriacao?: string;
  dataAlteracao?: string;

  produto: {
    ncm: string;
    descricao?: string;
    cest?: string;
    sku?: string;
    origemMercadoria?: OrigemMercadoria;
    produtoImportado?: boolean;
    codigoAnp?: string;
  };

  operacao: {
    cfop?: string;
    tipoOperacao?: TipoOperacaoFiscal;
    finalidade?: string;
  };

  localizacao: {
    ufOrigem?: string;
    ufDestino?: string;
    municipioOrigem?: string;
    municipioDestino?: string;
  };

  contribuinte: {
    crt?: CRT;
    regimeTributario?: RegimeTributario;
    contribuinteIcms?: boolean;
    consumidorFinal?: boolean;
  };

  classificacao: {
    cst?: string;
    csosn?: string;
    cClassTrib?: string;
    codigoBeneficioFiscal?: string;
    codigoEnquadramentoIpi?: string;
  };

  vigencia: {
    validFrom: string; // YYYY-MM-DD
    validTo?: string;   // YYYY-MM-DD
  };

  tributos: {
    icms?: {
      aplicavel: boolean;
      aliquotaInterna?: number;
      aliquotaInterestadual?: number;
      baseCalculoReducaoPct?: number;
      cst?: string;
      csosn?: string;
      isento?: boolean;
      diferido?: boolean;
      observacoes?: string;
    };
    icmsSt?: {
      aplicavel: boolean;
      mvaOriginal?: number;
      mvaAjustada?: number;
      aliquotaInternaDestino?: number;
      baseCalculoReducaoPct?: number;
      retencao?: boolean;
      modalidade?: string;
    };
    difal?: {
      aplicavel: boolean;
      aliquotaInternaDestino?: number;
      aliquotaInterestadual?: number;
      percentualPartilhaOrigem?: number;
      percentualPartilhaDestino?: number;
    };
    fcp?: {
      aplicavel: boolean;
      aliquota?: number;
      baseCalculoReducaoPct?: number;
    };
    ipi?: {
      aplicavel: boolean;
      cst?: string;
      enquadramento?: string;
      aliquota?: number;
      isento?: boolean;
    };
    pis?: {
      aplicavel: boolean;
      cst?: string;
      modalidade?: string;
      aliquota?: number;
      isento?: boolean;
      monofasico?: boolean;
    };
    cofins?: {
      aplicavel: boolean;
      cst?: string;
      modalidade?: string;
      aliquota?: number;
      isento?: boolean;
      monofasico?: boolean;
    };
    cbs?: {
      aplicavel: boolean;
      cClassTrib?: string;
      aliquota?: number;
      reducaoBasePct?: number;
      regime?: string;
      observacoes?: string;
    };
    ibs?: {
      aplicavel: boolean;
      cClassTrib?: string;
      aliquotaEstadual?: number;
      aliquotaMunicipal?: number;
      aliquotaTotal?: number;
      reducaoBasePct?: number;
      regime?: string;
      observacoes?: string;
    };
    is?: {
      aplicavel: boolean;
      aliquota?: number;
      baseEspecifica?: string;
      observacoes?: string;
    };
  };

  legislacaoFonte?: string;
}

// Catálogo de NCM
export interface NcmEntry {
  codigo: string;
  descricao: string;
  unidadeTributavel: string;
  cestPadrao?: string;
  tipi?: string;
  classificacaoFiscal?: string;
  observacoes?: string;
  ativo: boolean;
  regrasVinculadasCount?: number;
}

// Catálogo de CFOP
export interface CfopEntry {
  codigo: string;
  descricao: string;
  tipo: 'ENTRADA' | 'SAIDA';
  abrangencia: 'INTERNA' | 'INTERESTADUAL' | 'EXTERIOR';
  finalidade?: string;
  observacoes?: string;
  ativo: boolean;
}

// Catálogo de CEST
export interface CestEntry {
  codigo: string;
  ncm: string;
  descricao: string;
  segmento: string;
  ativo: boolean;
}

// CST e CSOSN
export interface CstCsosnEntry {
  codigo: string;
  descricao: string;
  tipo: 'ICMS' | 'PIS' | 'COFINS' | 'IPI';
  regime: 'NORMAL' | 'SIMPLES';
  ativo: boolean;
}

// Classificação Tributária cClassTrib oficial para CBS/IBS
export interface CClassTribEntry {
  codigo: string;
  descricao: string;
  cstRelacionado?: string;
  percentualReducao: number;
  tipoTratamento: string;
  vigenciaInicio: string;
  vigenciaFim?: string;
  observacao?: string;
  fonte: string;
}

// Matriz de Alíquotas UF x UF
export interface UfTaxRateEntry {
  id: string;
  ufOrigem: string;
  ufDestino: string;
  aliquotaInterna?: number;
  aliquotaInterestadual?: number;
  fcpPadrao?: number;
  vigenciaInicio: string;
  vigenciaFim?: string;
  observacao?: string;
  observacoes?: string;
}

// Contexto de Entrada do Motor Central
export interface TaxCalculationContext {
  productDescription?: string;
  sku?: string;
  ncm: string;
  cest?: string;
  cfop?: string;
  originState: string;
  destinationState: string;
  originMunicipality?: string;
  destinationMunicipality?: string;
  operationType: TipoOperacaoFiscal;
  consumerFinal: boolean;
  isContribuinteIcms: boolean;
  productOrigin?: OrigemMercadoria | string;
  regimeTributario?: RegimeTributario;
  crt?: CRT;
  cst?: string;
  csosn?: string;
  cClassTrib?: string;
  date?: string; // YYYY-MM-DD
  values: {
    valorOperacao: number;
    valorFrete?: number;
    valorSeguro?: number;
    valorOutrasDespesas?: number;
    valorDesconto?: number;
    quantidade?: number;
  };
}

// Detalhe de cada tributo apurado
export interface TaxItemDetail {
  aplicavel: boolean;
  baseCalculo: number;
  aliquota: number | null; // null significa "NÃO CONFIGURADO"
  valor: number;
  reducaoBasePct?: number;
  tipoAliquota?: 'INTERNA' | 'INTERESTADUAL' | 'IMPORTACAO' | 'NAO_CONFIGURADO';
  cst?: string;
  csosn?: string;
  cClassTrib?: string;
  status: string;
  explicacao: string;
  regraUtilizada?: string;
  fonte?: string;
  vigencia?: string;
}

// Resultado da Apuração do Motor Central calculateTaxes()
export interface TaxCalculationResult {
  status: TaxStatus;
  source: TaxSourceType;
  ruleId?: string;
  ruleName?: string;
  priorityApplied?: number;
  validFrom?: string;
  validTo?: string;
  totalTributos: number;
  cargaEfetivaPct: number;
  isEstimated: boolean;
  warnings: string[];
  explanationSteps: Array<{
    title: string;
    detail: string;
    valueStr: string;
  }>;

  icms: TaxItemDetail;
  icmsSt: TaxItemDetail & { mva?: number; aliquotaDestino?: number };
  difal: TaxItemDetail & { aliqInterna?: number; aliqInterestadual?: number; aliqDifal?: number; fcpValor?: number };
  fcp: TaxItemDetail;
  ipi: TaxItemDetail & { enquadramento?: string };
  pis: TaxItemDetail & { modalidade?: string };
  cofins: TaxItemDetail & { modalidade?: string };
  cbs: TaxItemDetail;
  ibs: TaxItemDetail & { aliquotaEstadual?: number; aliquotaMunicipal?: number };
  is: TaxItemDetail;

  // Enriquecimento com Motor de Vigência e IBPT (Lei 12.741/12 & EC 132/23)
  faseTransicao?: string;
  vigenciaFase?: string;
  ibpt?: {
    aliquotaFederal: number;
    aliquotaEstadual: number;
    aliquotaMunicipal: number;
    aliquotaTotal: number;
    valorTotal: number;
    textoTransparencia: string;
    versaoIBPT: string;
  };
  alertasVigencia?: Array<{
    id: string;
    titulo: string;
    mensagem: string;
    urgencia: string;
    diasRestantes: number;
  }>;
}

export interface Custos {
  preco_compra_bruto: number;
  custo_liquido_unitario: number;
}

export interface TributosUnitarios {
  aliquota_cbs_pct: number;
  valor_cbs_reais: number;
  aliquota_ibs_pct: number;
  valor_ibs_reais: number;
  aliquota_ipi_pct: number;
  valor_ipi_reais: number;
  total_impostos_reais: number;
}

export interface Precificacao {
  modo_utilizado: ModoPrecificacao;
  preco_venda_final: number;
  lucro_unitario_reais: number;
  margem_lucro_real_pct: number;
  margem_reais?: number;
}

export interface VisaoEstoqueConsolidada {
  valor_total_custo_bruto: number;
  valor_total_custo_liquido: number;
  faturamento_estimado_total: number;
  lucro_total_estimado: number;
}

export interface ProdutoOutput {
  id?: string; // ID único de identificação no banco/sistema
  idProduto?: string; // Identificador numérico ou código do produto
  sku: string;
  descricao: string;
  ncm: string;
  quantidade_estoque: number;
  custos: Custos;
  tributos_unitarios: TributosUnitarios;
  precificacao: Precificacao;
  visao_estoque_consolidada: VisaoEstoqueConsolidada;
  // Campos de classificação e rastreabilidade estendida
  brandId?: string;
  brandName?: string;
  codigoBarras?: string;
  unidade?: string;
  fabricante?: string;
  estoqueMinimo?: number;
  estoqueMaximo?: number;
  groupId?: string;
  groupName?: string;
  subgroupId?: string;
  subgroupName?: string;
  fornecedorNome?: string;
  fornecedorCnpj?: string;
  ultimaNfeChave?: string;
  origemEstoquePrincipal?: 'NFE' | 'MANUAL';
  ativo?: boolean;
  nfeOriginKey?: string;
  nfeOriginNumber?: string;
  lastNfeDate?: string;
  supplierName?: string;
  supplierCnpj?: string;
  tipoOrigemEstoque?: string;
  reforma_tributaria?: {
    aliquota_cbs_pct: number;
    aliquota_ibs_pct: number;
    aliquota_is_pct?: number;
    aliquota_ipi_pct?: number;
  };
}

export interface ItemOrcamento {
  id: string;
  sku: string;
  descricao: string;
  ncm: string;
  quantidade: number;
  preco_unitario: number;
  custo_unitario: number;
  subtotal: number;
  aliquota_cbs_pct: number;
  valor_cbs: number;
  aliquota_ibs_pct: number;
  valor_ibs: number;
  aliquota_ipi_pct: number;
  valor_ipi: number;
  total_tributos_item: number;
  lucro_item: number;
}

export interface QuadroTributarioConsolidado {
  total_cbs_reais: number;
  total_ibs_reais: number;
  total_ipi_reais: number;
  total_tributos_reais: number;
  carga_tributaria_efetiva_pct: number;
}

export type QuotationStatus =
  | 'RASCUNHO'
  | 'ABERTO'
  | 'ENVIADO'
  | 'APROVADO'
  | 'RECUSADO'
  | 'EXPIRADO'
  | 'CONVERTIDO_EM_VENDA'
  | 'CANCELADO';

export interface OrcamentoDetalhado {
  id?: string;
  numero_orcamento: string;
  cliente: string;
  clienteId?: string;
  clienteCpfCnpj?: string;
  clienteEmail?: string;
  clienteTelefone?: string;
  clienteUf?: string;
  clienteEndereco?: string;
  data_emissao: string;
  validadeDias?: number;
  dataValidade?: string;
  vendedor?: string;
  condicoesPagamento?: string;
  observacoes?: string;
  status?: QuotationStatus;
  itens: ItemOrcamento[];
  quadro_tributario_consolidado: QuadroTributarioConsolidado;
  subtotalGeral?: number;
  descontoTotal?: number;
  acrescimoTotal?: number;
  freteTotal?: number;
  valor_total_geral: number;
  custo_total_orcamento: number;
  lucro_total_orcamento: number;
  margem_lucro_efetiva_pct?: number;
  convertedSaleId?: string;
  convertedSaleNumber?: number;
  convertedAt?: string;
}

export interface RelatorioConsolidadoEstoque {
  total_itens_cadastrados: number;
  total_unidades_estoque: number;
  valor_total_estoque_bruto: number;
  valor_total_estoque_liquido: number;
  faturamento_potencial_total: number;
  lucro_potencial_total: number;
}

export interface MotorFiscalOutput {
  tipo_operacao: TipoOperacao;
  produto: ProdutoOutput;
  orcamento_detalhado?: OrcamentoDetalhado;
  relatorio_consolidado?: RelatorioConsolidadoEstoque;
  resumo_explicativo: string;
}

export interface NcmInfo {
  codigo: string;
  descricao: string;
  categoria: string;
  aliquota_cbs_padrao: number;
  aliquota_ibs_padrao: number;
  aliquota_ipi_padrao: number;
  regime: 'PADRAO' | 'REDUZIDO_60' | 'ISENTO_CESTA' | 'SELETIVO';
  observacao?: string;
}

export interface SimulacaoInput {
  sku: string;
  descricao: string;
  ncm: string;
  quantidade_estoque: number;
  preco_compra_bruto: number;
  credito_tributario_pct?: number;
  custo_liquido_unitario?: number;
  modo: ModoPrecificacao;
  margem_lucro_desejada_pct?: number; // Para MODO A
  preco_venda_fixo?: number;          // Para MODO B
  aliquota_cbs_pct: number;
  aliquota_ibs_pct: number;
  aliquota_ipi_pct: number;
}

// --- ESTRUTURA PARA IMPORTAÇÃO E PARSE DE XML DE NOTA FISCAL (NF-e / NFC-e) ---

export type OrigemTributacaoFiscal = 'XML' | 'PROJECTION' | 'NOT_AVAILABLE' | 'XML_NATIVO' | 'PROJECAO';
export type BadgeOrigemFiscal = 'DADOS_XML' | 'PROJECAO_PARAMETROS' | 'NAO_IDENTIFICADO';

export interface TributacaoIdentificadaXml {
  origem: OrigemTributacaoFiscal;
  origemBadge: BadgeOrigemFiscal;
  descricaoIdentificacao: string;
  aliquota_cbs_pct: number;
  valor_cbs_estimado: number;
  valorCbsItem?: number;
  aliquota_ibs_pct: number;
  valor_ibs_estimado: number;
  valorIbsItem?: number;
  aliquota_ipi_pct: number;
  valor_ipi_estimado: number;
  regime: string;
  regimeLabel?: string;
  isEstimated: boolean;
  legalBasis?: string;
  ruleVersion?: string;
}

export interface NfeItemImportado {
  itemNumero: number;
  codigo: string;
  descricao: string;
  ncm: string;
  ncmFormatado: string;
  cfop: string;
  unidade: string;
  quantidade: number;
  valorUnitario: number;
  valorTotal: number;
  valorFrete: number;
  valorDesconto: number;
  valorOutros: number;
  tributosNota: {
    icmsBase: number;
    icmsAliquota: number;
    icmsValor: number;
    pisValor: number;
    cofinsValor: number;
    ipiValor: number;
    totalTributosRecuperaveis: number;
  };
  sugestaoReforma: {
    aliquota_cbs_pct: number;
    aliquota_ibs_pct: number;
    aliquota_ipi_pct: number;
    categoria: string;
    regime: string;
  };
  tributacaoIdentificada?: TributacaoIdentificadaXml;
  taxResult?: TaxCalculationResult;
  custoLiquidoCalculado: number;
}

export interface ResumoTributacaoXml {
  origemGeral: BadgeOrigemFiscal;
  origemDominante?: string;
  badgeLabel: string;
  descricao: string;
  versaoRegras: string;
  aliquotaCbsReferencia?: number;
  aliquotaIbsReferencia?: number;
  totalCbsEstimado: number;
  totalIbsEstimado: number;
  totalIpiEstimado: number;
  totalTributosReforma: number;
  itensComXmlNativo: number;
  itensComProjecao: number;
  itensNaoIdentificados: number;
  itensIsentosCesta?: number;
  itensReduzidos?: number;
  itensPadrao?: number;
}

export interface NfeParsedData {
  chaveAcesso: string;
  numeroNF: string;
  serie: string;
  modelo: string;
  dataEmissao: string;
  dataSaidaEntrada?: string;
  naturezaOperacao: string;
  tipoOperacao?: string; // 0=Entrada, 1=Saída
  finalidade?: string;
  ambiente?: 'PRODUCAO' | 'HOMOLOGACAO';
  versaoXml?: string;
  protocolo?: string;
  emitente: {
    cnpjCpf: string;
    razaoSocial: string;
    nomeFantasia: string;
    ie: string;
    uf: string;
    municipio: string;
    endereco?: string;
    crt?: string;
  };
  destinatario: {
    cnpjCpf: string;
    razaoSocial: string;
    ie?: string;
    uf: string;
    municipio?: string;
    endereco?: string;
  };
  transporte?: {
    modalidade?: string;
    transportadoraNome?: string;
    transportadoraCnpj?: string;
    placa?: string;
    uf?: string;
    volumes?: number;
    peso?: number;
  };
  itens: NfeItemImportado[];
  totais: {
    valorProdutos: number;
    valorNota: number;
    valorFrete: number;
    valorSeguro?: number;
    valorDesconto: number;
    valorOutros?: number;
    totalII?: number;
    totalICMS: number;
    totalICMSST?: number;
    totalFCP?: number;
    totalPIS: number;
    totalCOFINS: number;
    totalIPI: number;
    totalCBS?: number;
    totalIBS?: number;
    totalCreditosRecuperaveis: number;
  };
  informacoesAdicionais?: {
    infCpl?: string;
    infAdFisco?: string;
  };
  resumoTributacao?: ResumoTributacaoXml;
  rawXml?: string;
}

// Configurações de Impressão da Notinha Fiscal / Cupom
export type FormatoImpressora = '80mm' | '58mm' | 'A4';
export type TamanhoFonteImpressora = 'compacto' | 'normal' | 'grande';

export interface PrintSettings {
  format: FormatoImpressora;
  fontSize: TamanhoFonteImpressora;
  showHeader: boolean;
  showFooter: boolean;
  imprimirQrCodePix: boolean;
  imprimirQuadroFiscal: boolean;
  razaoSocial: string;
  nomeFantasia: string;
  cnpjOuCpf: string;
  telefone: string;
  cidadeUf: string;
  chavePix: string;
}

// Compatibilidade
export type PrinterConfig = PrintSettings;

export interface XmlParseResult {
  success: boolean;
  data?: NfeParsedData;
  errorMessage?: string;
  rawXmlLength?: number;
}

// ==========================================
// RASTREABILIDADE DE ESTOQUE & MOVIMENTAÇÕES
// ==========================================

export type StockMovementType =
  | 'ENTRADA_NFE'
  | 'ENTRADA_MANUAL'
  | 'ENTRADA_BONIFICACAO'
  | 'ENTRADA_DEVOLUCAO'
  | 'SAIDA_VENDA'
  | 'SAIDA_AJUSTE'
  | 'AJUSTE'
  | 'PERDA_AVARIA'
  | 'INVENTARIO_BALANCO'
  | 'DEVOLUCAO'
  | 'TRANSFERENCIA';

export type MovementType = StockMovementType;

export interface StockMovement {
  id: string;
  productId: string; // SKU do produto
  productDescription: string;
  nfeId?: string; // Chave ou ID da NF-e
  nfeAccessKey?: string;
  nfeNumber?: string;
  nfeSeries?: string;
  itemNumber?: number;
  quantity: number; // Quantidade positiva (entrada) ou negativa (saída)
  unitCost: number;
  totalCost: number;
  movementDate: string;
  movementType: StockMovementType;
  source: 'NFE' | 'MANUAL' | 'VENDA' | 'AJUSTE' | 'TRANSFERENCIA';
  user?: string;
  notes?: string;
  saleId?: string;
  saleNumber?: string | number;
}

// ==========================================
// GRUPOS E SUBGRUPOS DE ESTOQUE
// ==========================================

export interface ProductSubgroup {
  id: string;
  groupId: string;
  nome: string;
  descricao?: string;
  ativo: boolean;
  ordem?: number;
  dataCriacao: string;
}

export interface ProductGroup {
  id: string;
  nome: string;
  descricao?: string;
  ativo: boolean;
  ordem?: number;
  dataCriacao: string;
  subgrupos?: ProductSubgroup[];
}

// ==========================================
// DOCUMENTO NF-e ARMAZENADO (HISTÓRICO PERMANENTE)
// ==========================================

export type NfeStatus =
  | 'IMPORTADA'
  | 'ESTOQUE_VINCULADO'
  | 'AGUARDANDO_CONFERENCIA'
  | 'COM_DIVERGENCIA'
  | 'AUTORIZADA'
  | 'REJEITADA'
  | 'CANCELADA'
  | 'DENEGADA'
  | 'PENDENTE';

export interface NfeDocumentStored {
  id: string; // chave de acesso ou id único
  accessKey: string;
  number: string;
  series: string;
  model: string;
  issueDate: string;
  entryDate: string;
  operationNature: string;
  operationType: '1' | '0' | string; // 1=Saída, 0=Entrada
  status: NfeStatus;
  ambiente: 'PRODUCAO' | 'HOMOLOGACAO';
  finalidade?: string;
  tipoEmissao?: string;
  protocol?: string;
  versionXml?: string;

  // Emitente
  emitCnpjCpf: string;
  emitRazaoSocial: string;
  emitNomeFantasia?: string;
  emitIe?: string;
  emitUf: string;
  emitMunicipio?: string;
  emitEndereco?: string;
  emitCrt?: string;

  // Destinatário
  destCnpjCpf: string;
  destRazaoSocial: string;
  destIe?: string;
  destUf: string;
  destMunicipio?: string;
  destEndereco?: string;

  // Transporte
  transporteModalidade?: string;
  transportadoraNome?: string;
  transportadoraCnpj?: string;
  transportePlaca?: string;
  transporteUf?: string;
  transporteVolumes?: number;
  transportePeso?: number;

  // Totais
  valorProdutos: number;
  valorFrete: number;
  valorSeguro: number;
  valorDesconto: number;
  valorOutros: number;
  valorTotalNfe: number;
  totalII?: number;
  totalIPI: number;
  totalPIS: number;
  totalCOFINS: number;
  totalICMS: number;
  totalICMSST?: number;
  totalFCP?: number;
  totalCBS?: number;
  totalIBS?: number;

  // Informações Adicionais
  informacoesComplementares?: string;
  observacoes?: string;

  // Itens
  itens: NfeItemImportado[];
  totalItens: number;

  // Vínculo ao estoque
  estoqueVinculado: boolean;
  dataVinculoEstoque?: string;
  movimentacoesGeradasIds?: string[];

  // Auditoria da NF-e
  usuarioImportador?: string;
  dataImportacao: string;
  usuarioConfirmador?: string;
  dataConfirmacao?: string;
  divergenciasIdentificadas?: string[];

  // XML original armazenado de forma íntegra
  rawXml?: string;
}

// ==========================================
// VENDAS & BAIXA DE ESTOQUE
// ==========================================

export type SaleStatus =
  | 'VENDA_EM_ABERTO'
  | 'VENDA_FINALIZADA'
  | 'VENDA_AGUARDANDO_DOCUMENTO_FISCAL'
  | 'NFE_EM_PROCESSAMENTO'
  | 'NFE_AUTORIZADA'
  | 'NFE_REJEITADA'
  | 'CANCELADA';

export interface SaleItem {
  id: string;
  sku: string;
  descricao: string;
  ncm: string;
  quantidade: number;
  precoUnitario: number;
  custoUnitario: number;
  descontoUnitario: number;
  subtotal: number;
  aliquotaCbs: number;
  valorCbs: number;
  aliquotaIbs: number;
  valorIbs: number;
  aliquotaIpi: number;
  valorIpi: number;
  totalTributos: number;
  lucroItem: number;
}

export type FormaPagamento =
  | 'PIX'
  | 'DINHEIRO'
  | 'CARTAO_CREDITO'
  | 'CARTAO_DEBITO'
  | 'BOLETO'
  | 'A_PRAZO';

export interface Sale {
  id: string; // Ex: VEND-2026-0001
  numero: number;
  dataHora: string;
  clienteNome: string;
  clienteCpfCnpj?: string;
  clienteUf?: string;
  formaPagamento: FormaPagamento;
  itens: SaleItem[];
  subtotal: number;
  descontoTotal: number;
  valorTotal: number;
  custoTotal: number;
  lucroTotal: number;
  totalCbs: number;
  totalIbs: number;
  totalIpi: number;
  totalTributos: number;
  status: SaleStatus;
  estoqueBaixado: boolean;
  fiscalDocumentId?: string;
  nfeChaveAcesso?: string;
  nfeNumero?: string;
  pixPayload?: string;
  pixKey?: string;
  observacoes?: string;
  convertedFromQuotationId?: string;
  convertedFromQuotationNumber?: string;
}

// ==========================================
// DOCUMENTO FISCAL GENÉRICO (NF-e, NFC-e)
// ==========================================

export type FiscalDocumentType = 'NFE' | 'NFCE' | 'OUTRO';

export type FiscalDocumentStatus =
  | 'RASCUNHO'
  | 'PRONTO_PARA_EMISSAO'
  | 'ENVIANDO'
  | 'AUTORIZADA'
  | 'REJEITADA'
  | 'DENEGADA'
  | 'CANCELADA'
  | 'CONTINGENCIA'
  | 'AGUARDANDO_INTEGRACAO'
  | 'INTEGRACAO_NAO_CONFIGURADA';

export interface FiscalDocument {
  id: string;
  type?: FiscalDocumentType | string;
  status: FiscalDocumentStatus;
  number?: string;
  series?: string;
  accessKey?: string;
  issueDate?: string;
  authorizationDate?: string;
  protocol?: string;
  environment?: 'PRODUCAO' | 'HOMOLOGACAO';
  xml?: string;
  relatedSaleId?: string;
  relatedNFeId?: string;
  motivoRejeicaoOuStatus?: string;
  numero?: string;
  serie?: string;
  tipo?: string;
  dataHoraEmissao?: string;
  vendaId?: string;
  valorTotal?: number;
  chaveAcesso?: string;
  danfeImpresso?: boolean;
}

// ==========================================
// CONFIGURAÇÃO DE CERTIFICADO DIGITAL A1
// ==========================================

export type AmbienteSefaz = 'PRODUCAO' | 'HOMOLOGACAO';

export type CertificadoStatus =
  | 'CERTIFICADO_NAO_CONFIGURADO'
  | 'CERTIFICADO_CONFIGURADO'
  | 'CERTIFICADO_INVALIDO'
  | 'INTEGRACAO_NAO_CONFIGURADA'
  | 'EMISSAO_NAO_HABILITADA'
  | 'PRONTO_PARA_EMISSAO'
  | 'VALIDO'
  | 'EXPIRADO'
  | 'NAO_CONFIGURADO'
  | 'PENDENTE';

export interface CertificateConfig {
  isConfigured: boolean;
  isValid: boolean;
  alias?: string;
  validUntil?: string;
  issuer?: string;
  environment: 'PRODUCAO' | 'HOMOLOGACAO';
  ambiente?: AmbienteSefaz;
  isEmissionEnabled: boolean;
  isIntegrationConfigured: boolean;
  status: CertificadoStatus;
  statusMessage: string;
  serieEmissao?: string;
  razaoSocial?: string;
  cnpj?: string;
  fileName?: string;
}

// ==========================================
// KIPSON ERP 1.0 — CLIENTES (CRM)
// ==========================================

export interface Customer {
  id: string;
  nomeRazaoSocial: string;
  nomeFantasia?: string;
  cpfCnpj: string;
  tipoPessoa: 'PF' | 'PJ';
  rg?: string;
  inscricaoEstadual?: string;
  inscricaoMunicipal?: string;
  isContribuinteIcms: boolean;
  isConsumidorFinal: boolean;
  customerTaxpayerStatus?: 'CONTRIBUINTE' | 'NAO_CONTRIBUINTE' | 'ISENTO' | 'NAO_INFORMADO';
  finalConsumer?: boolean | 'NAO_DETERMINADO';
  operationDestination?: 'REVENDA' | 'CONSUMO_PROPRIO' | 'INDUSTRIALIZACAO' | 'OUTRO';
  email: string;
  telefone: string;
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  municipio: string;
  uf: string;
  limiteCredito?: number;
  observacoes?: string;
  dataCadastro: string;
  ativo: boolean;
  totalCompras?: number;
  ultimaCompra?: string;
}

// ==========================================
// KIPSON ERP 1.0 — FORNECEDORES
// ==========================================

export interface Supplier {
  id: string;
  razaoSocial: string;
  nomeFantasia?: string;
  cnpj: string;
  cpfCnpj?: string;
  tipoPessoa?: 'PF' | 'PJ';
  rg?: string;
  inscricaoEstadual?: string;
  inscricaoMunicipal?: string;
  email: string;
  telefone: string;
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  municipio: string;
  uf: string;
  observacoes?: string;
  dataCadastro: string;
  totalNfeImportadas?: number;
  valorTotalComprado?: number;
  ultimaEntrada?: string;
  ativo: boolean;
}

// ==========================================
// KIPSON ERP 1.0 — USUÁRIOS E PERMISSÕES
// ==========================================

export type UserRole = 'ADMIN' | 'OPERADOR' | 'CONSULTA';

export interface AppUser {
  id: string;
  email: string;
  nome: string;
  role: UserRole;
  cargo?: string;
  departamento?: string;
  ativo: boolean;
  dataCadastro: string;
  ultimoAcesso?: string;
}

// ==========================================
// KIPSON ERP 1.0 — CONFIGURAÇÕES DE IMPRESSÃO A4 (ORÇAMENTO)
// ==========================================

// ==========================================
// KIPSON ERP 1.0 — MARCAS (ENTIDADE PRÓPRIA)
// ==========================================

export interface Brand {
  id: string;
  nome: string;
  descricao?: string;
  fabricante?: string;
  ativo: boolean;
  dataCadastro: string;
}

export interface QuotationPrintConfig {
  margemSuperiorMm: number;
  margemInferiorMm: number;
  margemEsquerdaMm: number;
  margemDireitaMm: number;
  tamanhoFontePt: number;
  exibirLogo: boolean;
  exibirCabecalho: boolean;
  exibirRodape: boolean;
  orientacao: 'RETRATO' | 'PAISAGEM';
  numeroCopias: number;
  paymentInQuotationEnabled: boolean; // default false (SEÇÃO 10)
}




