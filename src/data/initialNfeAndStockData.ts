import { NfeDocumentStored, StockMovement, Sale, CertificateConfig } from '../types';

export const INITIAL_NFE_DOCUMENTS: NfeDocumentStored[] = [];

export const INITIAL_STOCK_MOVEMENTS: StockMovement[] = [];

export const INITIAL_SALES: Sale[] = [];

export const INITIAL_CERTIFICATE_CONFIG: CertificateConfig = {
  status: 'NAO_CONFIGURADO',
  ambiente: 'HOMOLOGACAO',
  serieEmissao: '1',
  ultimoNumeroNfce: 0,
  ultimoNumeroNfe: 0,
};
