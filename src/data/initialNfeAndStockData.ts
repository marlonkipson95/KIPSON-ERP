import { NfeDocumentStored, StockMovement, Sale, CertificateConfig } from '../types';

export const INITIAL_NFE_DOCUMENTS: NfeDocumentStored[] = [];

export const INITIAL_STOCK_MOVEMENTS: StockMovement[] = [];

export const INITIAL_SALES: Sale[] = [];

export const INITIAL_CERTIFICATE_CONFIG: CertificateConfig = {
  isConfigured: false,
  isValid: false,
  environment: 'HOMOLOGACAO',
  ambiente: 'HOMOLOGACAO',
  isEmissionEnabled: false,
  isIntegrationConfigured: false,
  status: 'NAO_CONFIGURADO',
  statusMessage: 'Certificado digital A1 não configurado.',
  serieEmissao: '1',
};

