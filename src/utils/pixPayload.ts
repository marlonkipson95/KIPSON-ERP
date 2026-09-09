/**
 * Gerador de Payload Pix Padrão Banco Central do Brasil (BR Code / EMVCo)
 * Permite gerar o código Pix Copia e Cola e renderizar o QR Code dinâmico/estático com valor.
 */

// Chave Pix padrão configurável via variável de ambiente (VITE_DEFAULT_PIX_KEY)
export const DEFAULT_PIX_KEY =
  (typeof import.meta !== 'undefined' && (import.meta as any).env && (import.meta as any).env.VITE_DEFAULT_PIX_KEY) ||
  '00.000.000/0001-00';

interface PixParams {
  pixKey?: string;
  merchantName?: string;
  merchantCity?: string;
  amount?: number;
  txId?: string;
  description?: string;
}

/**
 * Formata um campo no padrão TLV (Tag-Length-Value)
 */
function formatTlv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${id}${len}${value}`;
}

/**
 * Remove acentos e caracteres especiais para compatibilidade com o padrão EMVCo do BACEN
 */
function sanitizeString(str: string, maxLength: number): string {
  const normalized = str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .toUpperCase();
  return normalized.substring(0, maxLength);
}

/**
 * Calcula o CRC16-CCITT (Polinômio 0x1021, valor inicial 0xFFFF)
 */
function calculateCrc16(payload: string): string {
  let crc = 0xffff;
  const polynomial = 0x1021;

  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ polynomial) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Gera a string Pix Copia e Cola completa
 */
export function generatePixPayload({
  pixKey = DEFAULT_PIX_KEY,
  merchantName = 'MOTOR FISCAL LTDA',
  merchantCity = 'SAO PAULO',
  amount,
  txId = '***',
}: PixParams): string {
  // Limpeza de campos
  const cleanKey = pixKey.trim();
  const safeName = sanitizeString(merchantName, 25) || 'RECEBEDOR';
  const safeCity = sanitizeString(merchantCity, 15) || 'BRASIL';
  const safeTxId = sanitizeString(txId, 25) || '***';

  // ID 00: Payload Format Indicator
  let payload = formatTlv('00', '01');

  // ID 26: Merchant Account Information (GUI + Chave Pix)
  const gui = formatTlv('00', 'br.gov.bcb.pix');
  const key = formatTlv('01', cleanKey);
  payload += formatTlv('26', `${gui}${key}`);

  // ID 52: Merchant Category Code (0000 = Padrão)
  payload += formatTlv('52', '0000');

  // ID 53: Transaction Currency (986 = BRL Real Brasileiro)
  payload += formatTlv('53', '986');

  // ID 54: Transaction Amount (opcional, mas obrigatório se informado)
  if (amount !== undefined && amount > 0) {
    const formattedAmount = amount.toFixed(2);
    payload += formatTlv('54', formattedAmount);
  }

  // ID 58: Country Code (BR)
  payload += formatTlv('58', 'BR');

  // ID 59: Merchant Name
  payload += formatTlv('59', safeName);

  // ID 60: Merchant City
  payload += formatTlv('60', safeCity);

  // ID 62: Additional Data Field (TxId)
  const txIdField = formatTlv('05', safeTxId);
  payload += formatTlv('62', txIdField);

  // ID 63: CRC16 (Tag + Tamanho 04)
  const payloadToCrc = `${payload}6304`;
  const checksum = calculateCrc16(payloadToCrc);

  return `${payloadToCrc}${checksum}`;
}
