import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { OrcamentoDetalhado, PrintSettings, FormatoImpressora, TamanhoFonteImpressora } from '../types';
import { formatCurrencyBRL, formatPercent } from '../utils/calculator';
import { generatePixPayload, DEFAULT_PIX_KEY } from '../utils/pixPayload';
import {
  Printer,
  Copy,
  Check,
  QrCode,
  Download,
  X,
  ShieldCheck,
  Receipt,
  Settings2,
  Save,
  RotateCcw,
  Sliders,
  Store,
  Phone,
  MapPin,
  FileText,
  Building2,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';

interface FiscalReceiptModalProps {
  quote: OrcamentoDetalhado;
  isOpen: boolean;
  onClose: () => void;
  pixKey?: string;
  merchantName?: string;
  merchantCity?: string;
}

const STORAGE_KEY_PRINTER = 'erp_print_settings';

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  format: '80mm',
  fontSize: 'normal',
  showHeader: true,
  showFooter: true,
  imprimirQrCodePix: true,
  imprimirQuadroFiscal: true,
  razaoSocial: 'COMERCIO & DISTRIBUICAO LTDA',
  nomeFantasia: 'LOJA PRINCIPAL',
  cnpjOuCpf: '12.345.678/0001-99',
  telefone: '(11) 98765-4321',
  cidadeUf: 'SAO PAULO - SP',
  chavePix: DEFAULT_PIX_KEY, // '39807853869'
};

export const FiscalReceiptModal: React.FC<FiscalReceiptModalProps> = ({
  quote,
  isOpen,
  onClose,
  pixKey = DEFAULT_PIX_KEY,
  merchantName = 'COMERCIO & DISTRIBUICAO LTDA',
  merchantCity = 'SAO PAULO',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pixPayload, setPixPayload] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  // Painel de configuração da impressora
  const [isConfigOpen, setIsConfigOpen] = useState<boolean>(false);
  const [printerConfig, setPrinterConfig] = useState<PrintSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PRINTER);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_PRINT_SETTINGS,
          ...parsed,
          chavePix: parsed.chavePix || DEFAULT_PIX_KEY,
        };
      }
    } catch {
      // fallback
    }
    return {
      ...DEFAULT_PRINT_SETTINGS,
      razaoSocial: merchantName || DEFAULT_PRINT_SETTINGS.razaoSocial,
      cidadeUf: merchantCity ? `${merchantCity} - SP` : DEFAULT_PRINT_SETTINGS.cidadeUf,
      chavePix: pixKey || DEFAULT_PIX_KEY,
    };
  });

  const [savedSuccessMsg, setSavedSuccessMsg] = useState<string | null>(null);

  // Atualizar configuração imediatamente e salvar em localStorage
  const updateConfig = (newConfig: Partial<PrintSettings>) => {
    setPrinterConfig((prev) => {
      const updated = { ...prev, ...newConfig };
      try {
        localStorage.setItem(STORAGE_KEY_PRINTER, JSON.stringify(updated));
      } catch (e) {
        console.error('Erro ao salvar configurações no localStorage:', e);
      }
      return updated;
    });
  };

  // Salvar explicitamente
  const handleSavePrinterConfig = () => {
    try {
      localStorage.setItem(STORAGE_KEY_PRINTER, JSON.stringify(printerConfig));
      setSavedSuccessMsg('Configurações da impressora salvas localmente!');
      setTimeout(() => setSavedSuccessMsg(null), 3000);
    } catch (e) {
      console.error('Erro ao salvar preferências:', e);
    }
  };

  // Restaurar padrões
  const handleResetDefaults = () => {
    const defaults: PrintSettings = {
      ...DEFAULT_PRINT_SETTINGS,
      chavePix: DEFAULT_PIX_KEY,
    };
    setPrinterConfig(defaults);
    try {
      localStorage.setItem(STORAGE_KEY_PRINTER, JSON.stringify(defaults));
      setSavedSuccessMsg('Configurações restauradas para os valores padrão.');
      setTimeout(() => setSavedSuccessMsg(null), 3000);
    } catch (e) {
      console.error('Erro ao resetar:', e);
    }
  };

  // Gera o payload Pix e renderiza o QR Code
  useEffect(() => {
    if (!isOpen) return;

    const activePixKey = printerConfig.chavePix || pixKey || DEFAULT_PIX_KEY;
    const activeMerchant = printerConfig.nomeFantasia || printerConfig.razaoSocial || merchantName;
    const activeCity = printerConfig.cidadeUf.split('-')[0].trim() || merchantCity;

    try {
      const payload = generatePixPayload({
        pixKey: activePixKey,
        merchantName: activeMerchant,
        merchantCity: activeCity,
        amount: quote.valor_total_geral,
        txId: quote.numero_orcamento.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20) || 'ORC1',
      });
      setPixPayload(payload);

      // Renderiza QR Code no canvas
      if (canvasRef.current && printerConfig.imprimirQrCodePix) {
        const qrSize =
          printerConfig.format === '58mm'
            ? 125
            : printerConfig.format === 'A4'
            ? 160
            : 160;

        QRCode.toCanvas(
          canvasRef.current,
          payload,
          {
            width: qrSize,
            margin: 1,
            color: {
              dark: '#000000',
              light: '#ffffff',
            },
            errorCorrectionLevel: 'M',
          },
          (error) => {
            if (error) {
              console.error('Erro ao gerar QRCode:', error);
              setQrError('Não foi possível gerar a imagem do QR Code.');
            } else {
              setQrError(null);
            }
          }
        );
      }
    } catch (err: any) {
      console.error('Erro na geração Pix:', err);
      setQrError('Erro no payload Pix.');
    }
  }, [isOpen, quote, printerConfig, pixKey, merchantName, merchantCity]);

  if (!isOpen) return null;

  // Copiar chave Pix
  const handleCopyKey = () => {
    navigator.clipboard.writeText(printerConfig.chavePix || DEFAULT_PIX_KEY);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  // Copiar código Pix Copia e Cola
  const handleCopyPayload = () => {
    navigator.clipboard.writeText(pixPayload);
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
  };

  // Imprimir documento
  const handlePrintReceipt = () => {
    window.print();
  };

  // Baixar notinha em arquivo texto formatado (estritamente livre de custos/margens)
  const handleDownloadTxt = () => {
    const is58 = printerConfig.format === '58mm';
    const isA4 = printerConfig.format === 'A4';
    const sep = is58
      ? '--------------------------------\n'
      : isA4
      ? '================================================================================\n'
      : '================================================\n';

    let txt = sep;
    txt += isA4
      ? `               DOCUMENTO AUXILIAR DE VENDA E ORÇAMENTO (EC 132/23)              \n`
      : `       CUPOM DE VENDA / ORCAMENTO       \n`;
    txt += sep;

    if (printerConfig.showHeader) {
      txt += `EMPRESA: ${printerConfig.razaoSocial}\n`;
      if (printerConfig.nomeFantasia) txt += `FANTASIA: ${printerConfig.nomeFantasia}\n`;
      if (printerConfig.cnpjOuCpf) txt += `CNPJ/CPF: ${printerConfig.cnpjOuCpf}\n`;
      if (printerConfig.telefone) txt += `TEL: ${printerConfig.telefone}\n`;
      txt += `LOCAL: ${printerConfig.cidadeUf}\n`;
      txt += sep;
    }

    txt += `DOCUMENTO: ${quote.numero_orcamento}\n`;
    txt += `EMISSAO:   ${quote.data_emissao}\n`;
    txt += `CLIENTE:   ${quote.cliente}\n`;
    txt += sep;

    if (is58) {
      txt += `ITEM  QTD x UNIT        TOTAL(R$)\n`;
    } else if (isA4) {
      txt += `ITEM  DESCRICAO               NCM         QTD    PRECO UNIT.    SUBTOTAL (R$)\n`;
    } else {
      txt += `ITEM  DESCRICAO / NCM       QTD x UNIT    TOTAL (R$)\n`;
    }
    txt += sep;

    quote.itens.forEach((it, idx) => {
      const n = (idx + 1).toString().padStart(2, '0');
      if (isA4) {
        const desc = it.descricao.padEnd(24, ' ').slice(0, 24);
        const ncmStr = it.ncm.padEnd(10, ' ').slice(0, 10);
        const qtdStr = it.quantidade.toString().padStart(4, ' ');
        const unitStr = formatCurrencyBRL(it.preco_unitario).padStart(12, ' ');
        const subStr = formatCurrencyBRL(it.subtotal).padStart(14, ' ');
        txt += `${n}   ${desc}  ${ncmStr}  ${qtdStr}  ${unitStr}   ${subStr}\n`;
        txt += `     Tribs: CBS ${it.aliquota_cbs_pct}% + IBS ${it.aliquota_ibs_pct}% = ${formatCurrencyBRL(it.total_tributos_item)}\n`;
      } else {
        txt += `${n} ${it.descricao}\n`;
        txt += `   NCM ${it.ncm} | ${it.quantidade} UN x ${formatCurrencyBRL(it.preco_unitario)} = ${formatCurrencyBRL(it.subtotal)}\n`;
        txt += `   Tribs: CBS ${it.aliquota_cbs_pct}% + IBS ${it.aliquota_ibs_pct}% = ${formatCurrencyBRL(it.total_tributos_item)}\n`;
      }
    });

    txt += sep;
    txt += `TOTAL DOS PRODUTOS:  ${formatCurrencyBRL(quote.valor_total_geral)}\n`;
    txt += `TOTAL A PAGAR:       ${formatCurrencyBRL(quote.valor_total_geral)}\n`;
    txt += sep;

    if (printerConfig.imprimirQuadroFiscal) {
      txt += `TRANSPARENCIA FISCAL (LEI 12.741 / EC 132/23)\n`;
      txt += `Estimativa de CBS (Federal):     ${formatCurrencyBRL(quote.quadro_tributario_consolidado.total_cbs_reais)}\n`;
      txt += `Estimativa de IBS (Subnacional): ${formatCurrencyBRL(quote.quadro_tributario_consolidado.total_ibs_reais)}\n`;
      txt += `Total Tributos Estimados:        ${formatCurrencyBRL(quote.quadro_tributario_consolidado.total_tributos_reais)} (${formatPercent(quote.quadro_tributario_consolidado.carga_tributaria_efetiva_pct)})\n`;
      txt += sep;
    }

    if (printerConfig.imprimirQrCodePix) {
      txt += `PAGAMENTO PIX (BANCO CENTRAL):\n`;
      txt += `CHAVE: ${printerConfig.chavePix || DEFAULT_PIX_KEY}\n`;
      txt += `VALOR: ${formatCurrencyBRL(quote.valor_total_geral)}\n`;
      txt += `PIX COPIA E COLA:\n${pixPayload}\n`;
      txt += sep;
    }

    if (printerConfig.showFooter) {
      txt += `SISTEMA DE GESTAO COMERCIAL - REFORMA TRIBUTARIA (EC 132/23)\n`;
      txt += `OBRIGADO PELA PREFERENCIA!\n`;
      txt += sep;
    }

    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cupom_${quote.numero_orcamento}_${printerConfig.format.toLowerCase()}_${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Classes dinâmicas para a largura e tamanho da fonte na tela e impressão
  const getContainerWidthClass = () => {
    switch (printerConfig.format) {
      case '58mm':
        return 'w-[260px] max-w-[260px]';
      case 'A4':
        return 'w-full max-w-3xl';
      case '80mm':
      default:
        return 'w-[350px] max-w-[350px]';
    }
  };

  const getFontSizeClass = () => {
    switch (printerConfig.fontSize) {
      case 'compacto':
        return 'text-[10px] leading-tight';
      case 'grande':
        return 'text-[13px] leading-normal';
      case 'normal':
      default:
        return 'text-[11.5px] leading-snug';
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-fadeIn"
    >
      {/* Estilo CSS rigoroso de impressão para não despadronizar a bobina térmica nem a folha A4 */}
      <style>
        {`
          @media print {
            body * {
              visibility: hidden !important;
            }
            #printable-document-area, #printable-document-area * {
              visibility: visible !important;
            }
            #printable-document-area {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              margin: 0 !important;
              padding: ${
                printerConfig.format === '58mm'
                  ? '2mm'
                  : printerConfig.format === 'A4'
                  ? '12mm'
                  : '4mm'
              } !important;
              width: ${
                printerConfig.format === '58mm'
                  ? '54mm'
                  : printerConfig.format === 'A4'
                  ? '100%'
                  : '76mm'
              } !important;
              max-width: ${
                printerConfig.format === '58mm'
                  ? '54mm'
                  : printerConfig.format === 'A4'
                  ? '100%'
                  : '76mm'
              } !important;
              background-color: #ffffff !important;
              color: #000000 !important;
              box-shadow: none !important;
              border: none !important;
              border-radius: 0 !important;
              font-family: ${
                printerConfig.format === 'A4'
                  ? 'system-ui, -apple-system, sans-serif'
                  : "'Courier New', Courier, monospace"
              } !important;
            }
            .print\\:hidden {
              display: none !important;
            }
            @page {
              size: ${
                printerConfig.format === '58mm'
                  ? '58mm auto'
                  : printerConfig.format === 'A4'
                  ? 'A4 portrait'
                  : '80mm auto'
              };
              margin: ${printerConfig.format === 'A4' ? '10mm' : '0mm'};
            }
          }
        `}
      </style>

      <div className="relative w-full max-w-5xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[95vh]">
        {/* Barra Superior de Ações */}
        <div className="print:hidden flex items-center justify-between px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 shrink-0">
          <div className="flex items-center space-x-2.5">
            <Receipt className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  Documento Comercial & Cupom
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  {printerConfig.format === '80mm'
                    ? 'Bobina 80mm'
                    : printerConfig.format === '58mm'
                    ? 'Mini Térmica 58mm'
                    : 'Folha A4 Executiva'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Layout adaptável com proteção total de dados internos (sem custos ou margens)
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* Botão Configurar Impressora */}
            <button
              id="btn-toggle-printer-config"
              type="button"
              onClick={() => setIsConfigOpen(!isConfigOpen)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                isConfigOpen
                  ? 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              <Settings2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>Configurar Impressora</span>
            </button>

            {/* Botão Imprimir */}
            <button
              id="btn-print-receipt"
              type="button"
              onClick={handlePrintReceipt}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Imprimir</span>
            </button>

            {/* Botão Download TXT */}
            <button
              type="button"
              onClick={handleDownloadTxt}
              title="Baixar arquivo de texto puro formatado para o modelo atual"
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4" />
            </button>

            {/* Fechar */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Gaveta de Configuração da Impressora */}
        {isConfigOpen && (
          <div className="print:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 p-4 sm:p-5 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700 mb-4">
              <div className="flex items-center space-x-2">
                <Sliders className="h-4 w-4 text-emerald-500" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Painel de Configuração da Impressora & Preferências Locais
                </h4>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Restaurar Padrão</span>
                </button>
                <button
                  type="button"
                  onClick={handleSavePrinterConfig}
                  className="flex items-center space-x-1 px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <Save className="h-3 w-3" />
                  <span>Salvar Preferências</span>
                </button>
              </div>
            </div>

            {savedSuccessMsg && (
              <div className="mb-3 p-2 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs rounded-lg flex items-center space-x-1.5 font-semibold">
                <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>{savedSuccessMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {/* Coluna 1: Formato da Impressora e Tipografia */}
              <div className="space-y-3 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <div>
                  <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                    Formato de Impressão:
                  </label>
                  <div className="space-y-1.5">
                    <label className="flex items-center space-x-2 cursor-pointer p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                      <input
                        type="radio"
                        name="printer_format"
                        checked={printerConfig.format === '80mm'}
                        onChange={() => updateConfig({ format: '80mm' })}
                        className="text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <span className="font-semibold text-slate-900 dark:text-white">
                        Térmica 80mm (Padrão PDV/NFC-e)
                      </span>
                    </label>

                    <label className="flex items-center space-x-2 cursor-pointer p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                      <input
                        type="radio"
                        name="printer_format"
                        checked={printerConfig.format === '58mm'}
                        onChange={() => updateConfig({ format: '58mm' })}
                        className="text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <span className="font-semibold text-slate-900 dark:text-white">
                        Mini Térmica 58mm (POS / Maquininha)
                      </span>
                    </label>

                    <label className="flex items-center space-x-2 cursor-pointer p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                      <input
                        type="radio"
                        name="printer_format"
                        checked={printerConfig.format === 'A4'}
                        onChange={() => updateConfig({ format: 'A4' })}
                        className="text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <span className="font-semibold text-slate-900 dark:text-white">
                        Folha A4 (Documento Formal / Proposta)
                      </span>
                    </label>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                    Tamanho da Fonte:
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {(['compacto', 'normal', 'grande'] as TamanhoFonteImpressora[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => updateConfig({ fontSize: sz })}
                        className={`py-1 text-center font-semibold rounded capitalize transition-colors ${
                          printerConfig.fontSize === sz
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Coluna 2: Elementos Visíveis (Cabeçalho, Rodapé, Pix e Tributos) */}
              <div className="space-y-3 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <label className="block font-bold text-slate-800 dark:text-slate-200">
                  Exibição de Seções:
                </label>
                <div className="space-y-2">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={printerConfig.showHeader}
                      onChange={(e) => updateConfig({ showHeader: e.target.checked })}
                      className="rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                      Exibir Cabeçalho do Emissor
                    </span>
                  </label>

                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={printerConfig.showFooter}
                      onChange={(e) => updateConfig({ showFooter: e.target.checked })}
                      className="rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                      Exibir Rodapé Institucional
                    </span>
                  </label>

                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={printerConfig.imprimirQrCodePix}
                      onChange={(e) => updateConfig({ imprimirQrCodePix: e.target.checked })}
                      className="rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                      Exibir QR Code Pix (Banco Central)
                    </span>
                  </label>

                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={printerConfig.imprimirQuadroFiscal}
                      onChange={(e) => updateConfig({ imprimirQuadroFiscal: e.target.checked })}
                      className="rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                      Quadro CBS / IBS (Lei 12.741 / EC 132/23)
                    </span>
                  </label>

                  <div className="p-2.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-800/50 text-[11px] text-emerald-800 dark:text-emerald-300 space-y-0.5">
                    <span className="font-bold flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Privacidade Garantida:
                    </span>
                    <p className="text-[10.5px] leading-tight">
                      Custos de aquisição, markups e margens de lucro <strong>nunca</strong> são expostos em documentos impressos.
                    </p>
                  </div>
                </div>
              </div>

              {/* Coluna 3: Identificação do Emissor & Chave Pix */}
              <div className="space-y-2 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <div>
                  <label className="block font-bold text-slate-800 dark:text-slate-200 mb-0.5">
                    Razão Social:
                  </label>
                  <input
                    type="text"
                    value={printerConfig.razaoSocial}
                    onChange={(e) => updateConfig({ razaoSocial: e.target.value })}
                    className="w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
                    Nome Fantasia:
                  </label>
                  <input
                    type="text"
                    value={printerConfig.nomeFantasia}
                    onChange={(e) => updateConfig({ nomeFantasia: e.target.value })}
                    className="w-full px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
                      CNPJ / CPF:
                    </label>
                    <input
                      type="text"
                      value={printerConfig.cnpjOuCpf}
                      onChange={(e) => updateConfig({ cnpjOuCpf: e.target.value })}
                      className="w-full px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
                      Telefone:
                    </label>
                    <input
                      type="text"
                      value={printerConfig.telefone}
                      onChange={(e) => updateConfig({ telefone: e.target.value })}
                      className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
                    Chave Pix (Oficial Banco Central):
                  </label>
                  <input
                    type="text"
                    value={printerConfig.chavePix}
                    onChange={(e) => updateConfig({ chavePix: e.target.value })}
                    placeholder="39807853869"
                    className="w-full px-2.5 py-1 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Área Visual do Documento (Preview em Tempo Real) */}
        <div className="overflow-y-auto p-4 sm:p-6 bg-slate-200 dark:bg-slate-950 flex justify-center items-start min-h-[400px]">
          {/* LAYOUT A4 FORMAL / PROPOSTA COMERCIAL */}
          {printerConfig.format === 'A4' ? (
            <div
              id="printable-document-area"
              className="w-full max-w-3xl bg-white text-slate-900 p-8 sm:p-10 rounded-xl shadow-xl border border-slate-200 text-xs font-sans transition-all"
            >
              {/* Cabeçalho A4 */}
              {printerConfig.showHeader && (
                <div className="pb-5 border-b-2 border-slate-800 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div>
                    <div className="text-xl font-extrabold uppercase tracking-tight text-slate-900">
                      {printerConfig.razaoSocial}
                    </div>
                    {printerConfig.nomeFantasia && (
                      <div className="text-xs font-semibold text-slate-600">
                        {printerConfig.nomeFantasia}
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500 mt-1 space-y-0.5">
                      {printerConfig.cnpjOuCpf && <div>CNPJ/CPF: {printerConfig.cnpjOuCpf}</div>}
                      {printerConfig.telefone && <div>Telefone: {printerConfig.telefone}</div>}
                      <div>Localidade: {printerConfig.cidadeUf}</div>
                    </div>
                  </div>

                  <div className="text-right sm:border-l sm:border-slate-200 sm:pl-6 space-y-1">
                    <div className="inline-block px-3 py-1 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 font-bold text-xs uppercase tracking-wider">
                      Orçamento / Venda Comercial
                    </div>
                    <div className="text-sm font-mono font-bold text-slate-900">
                      Nº {quote.numero_orcamento}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Data: <span className="font-semibold text-slate-800">{quote.data_emissao}</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Cliente: <span className="font-semibold text-slate-800">{quote.cliente}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tabela de Itens A4 */}
              <div className="my-6">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b-2 border-slate-800 bg-slate-100 text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-2.5 px-3 w-10 text-center">#</th>
                      <th className="py-2.5 px-3">Descrição da Mercadoria</th>
                      <th className="py-2.5 px-3 font-mono">NCM</th>
                      <th className="py-2.5 px-3 text-center">Qtd</th>
                      <th className="py-2.5 px-3 text-right">Preço Unit.</th>
                      <th className="py-2.5 px-3 text-right">Subtotal</th>
                      <th className="py-2.5 px-3 text-right">Trib. Estimados</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {quote.itens.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-500">
                          {(idx + 1).toString().padStart(2, '0')}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{item.descricao}</div>
                          <div className="text-[10px] text-slate-400 font-mono">SKU: {item.sku}</div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-700 font-semibold">
                          {item.ncm}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-semibold">
                          {item.quantidade}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          {formatCurrencyBRL(item.preco_unitario)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          {formatCurrencyBRL(item.subtotal)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                          {formatCurrencyBRL(item.total_tributos_item)}
                          <span className="block text-[9px] text-slate-400">
                            CBS {item.aliquota_cbs_pct}% + IBS {item.aliquota_ibs_pct}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Seção Inferior em 2 Colunas: Pix & Totais */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 pt-4 border-t-2 border-slate-800">
                {/* Coluna Esquerda: Pagamento Pix */}
                <div className="sm:col-span-6 bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center space-x-1.5 font-bold text-xs uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-2">
                    <QrCode className="h-4 w-4 text-emerald-600" />
                    <span>Pagamento Instantâneo Pix</span>
                  </div>

                  <div className="flex items-center space-x-4">
                    {printerConfig.imprimirQrCodePix && (
                      <div className="p-1 bg-white border border-slate-300 rounded-lg shadow-xs shrink-0">
                        <canvas ref={canvasRef} className="max-w-[140px] max-h-[140px]" />
                      </div>
                    )}
                    <div className="space-y-1.5 text-xs">
                      <div>
                        <span className="text-slate-500 block text-[10px]">Chave Pix:</span>
                        <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200 inline-block">
                          {printerConfig.chavePix || DEFAULT_PIX_KEY}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyKey}
                          className="print:hidden text-[10px] text-emerald-600 hover:text-emerald-700 font-bold ml-1.5 cursor-pointer"
                        >
                          {copiedKey ? 'Copiado!' : 'Copiar'}
                        </button>
                      </div>

                      <div>
                        <span className="text-slate-500 block text-[10px]">Beneficiário:</span>
                        <span className="font-semibold text-slate-800">
                          {printerConfig.nomeFantasia || printerConfig.razaoSocial}
                        </span>
                      </div>

                      <div className="print:hidden pt-1">
                        <button
                          type="button"
                          onClick={handleCopyPayload}
                          className="flex items-center space-x-1 px-2 py-1 rounded bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-300 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          {copiedPayload ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span>Pix Copiado!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3 text-slate-500" />
                              <span>Copiar Pix Copia e Cola</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Coluna Direita: Totais e Transparência Fiscal */}
                <div className="sm:col-span-6 space-y-3">
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal dos Produtos:</span>
                      <span className="font-mono font-semibold">{formatCurrencyBRL(quote.valor_total_geral)}</span>
                    </div>
                    <div className="flex justify-between items-baseline pt-2 border-t-2 border-slate-800 text-sm font-extrabold text-slate-900">
                      <span>VALOR TOTAL A PAGAR:</span>
                      <span className="text-lg font-mono text-emerald-700 font-black">
                        {formatCurrencyBRL(quote.valor_total_geral)}
                      </span>
                    </div>
                  </div>

                  {/* Quadro Tributário Obrigatório */}
                  {printerConfig.imprimirQuadroFiscal && (
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-[11px] space-y-1">
                      <div className="font-bold text-slate-800 uppercase flex items-center justify-between border-b border-slate-200 pb-1 text-[10px]">
                        <span>Transparência Fiscal (Lei 12.741 / EC 132/23)</span>
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Estimativa CBS (Federal):</span>
                        <span className="font-mono font-semibold">
                          {formatCurrencyBRL(quote.quadro_tributario_consolidado.total_cbs_reais)}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Estimativa IBS (Estadual/Mun.):</span>
                        <span className="font-mono font-semibold">
                          {formatCurrencyBRL(quote.quadro_tributario_consolidado.total_ibs_reais)}
                        </span>
                      </div>
                      {quote.quadro_tributario_consolidado.total_ipi_reais > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>IPI / Imposto Seletivo:</span>
                          <span className="font-mono font-semibold">
                            {formatCurrencyBRL(quote.quadro_tributario_consolidado.total_ipi_reais)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                        <span>Total de Tributos Estimados:</span>
                        <span className="font-mono text-emerald-700">
                          {formatCurrencyBRL(quote.quadro_tributario_consolidado.total_tributos_reais)} (
                          {formatPercent(quote.quadro_tributario_consolidado.carga_tributaria_efetiva_pct)})
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Rodapé A4 */}
              {printerConfig.showFooter && (
                <div className="mt-8 pt-4 border-t border-slate-200 text-center text-[10px] text-slate-500 space-y-0.5">
                  <div>Documento emitido em conformidade com as diretrizes da Reforma Tributária Nacional (EC 132/2023).</div>
                  <div>Este documento não substitui a Nota Fiscal Eletrônica (NF-e/NFC-e) oficial.</div>
                  <div className="text-[9px] font-mono text-slate-400 mt-1">
                    AUTENTICAÇÃO: {quote.numero_orcamento}-{Date.now().toString(36).toUpperCase()}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* LAYOUT CUPOM TÉRMICO (80mm ou 58mm) */
            <div
              id="printable-document-area"
              className={`${getContainerWidthClass()} ${getFontSizeClass()} bg-white text-black font-mono p-4 sm:p-5 rounded-xl shadow-lg border border-slate-200 transition-all`}
            >
              {/* Cabeçalho do Emissor */}
              {printerConfig.showHeader && (
                <div className="text-center pb-2.5 border-b border-dashed border-slate-400">
                  <div className="font-black text-sm uppercase tracking-tight">
                    {printerConfig.razaoSocial || 'LOJA COMERCIAL'}
                  </div>
                  {printerConfig.nomeFantasia && (
                    <div className="text-[10px] font-bold text-slate-800">
                      {printerConfig.nomeFantasia}
                    </div>
                  )}
                  {printerConfig.cnpjOuCpf && (
                    <div className="text-[10px] text-slate-700 mt-0.5">
                      CNPJ/CPF: {printerConfig.cnpjOuCpf}
                    </div>
                  )}
                  {printerConfig.telefone && (
                    <div className="text-[10px] text-slate-700">
                      Tel: {printerConfig.telefone}
                    </div>
                  )}
                  <div className="text-[10px] text-slate-700">
                    {printerConfig.cidadeUf}
                  </div>
                  <div className="text-[9px] text-slate-600 mt-1 uppercase font-bold tracking-wider">
                    DOCUMENTO AUXILIAR DE VENDA E ORÇAMENTO
                  </div>
                  <div className="text-[8px] text-slate-500">
                    Em conformidade com a Reforma Tributária (EC 132/23)
                  </div>
                </div>
              )}

              {/* Metadados da Operação */}
              <div className="py-2 border-b border-dashed border-slate-400 space-y-0.5 text-[10.5px]">
                <div className="flex justify-between">
                  <span className="text-slate-600">Doc:</span>
                  <span className="font-bold">{quote.numero_orcamento}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Emissão:</span>
                  <span>{quote.data_emissao}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Cliente:</span>
                  <span className="font-semibold truncate max-w-[180px]">{quote.cliente}</span>
                </div>
              </div>

              {/* Cabeçalho da Relação de Itens */}
              <div className="py-1.5 border-b border-black text-[10px] font-bold uppercase flex justify-between">
                <span>Item / Qtd x Unit</span>
                <span>Subtotal</span>
              </div>

              {/* Listagem Padronizada dos Itens (Sem vazamento de custos de compra!) */}
              <div className="divide-y divide-dashed divide-slate-300 py-1">
                {quote.itens.map((item, idx) => (
                  <div key={item.id || idx} className="py-1.5 space-y-0.5">
                    <div className="flex justify-between font-bold">
                      <span className="truncate pr-1">
                        {(idx + 1).toString().padStart(2, '0')} {item.descricao}
                      </span>
                      <span className="shrink-0">{formatCurrencyBRL(item.subtotal)}</span>
                    </div>

                    <div className="flex justify-between text-[10px] text-slate-700">
                      <span>
                        NCM: <strong>{item.ncm}</strong> • {item.quantidade} UN x {formatCurrencyBRL(item.preco_unitario)}
                      </span>
                    </div>

                    <div className="text-[9px] text-slate-600 flex justify-between bg-slate-50 px-1 py-0.5 rounded">
                      <span>Tribs: CBS {item.aliquota_cbs_pct}% + IBS {item.aliquota_ibs_pct}%</span>
                      <span>Total Trib: {formatCurrencyBRL(item.total_tributos_item)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Totais Gerais */}
              <div className="pt-2 pb-2 border-t-2 border-black space-y-1">
                <div className="flex justify-between text-[11px] text-slate-700">
                  <span>Qtd Total de Itens:</span>
                  <span>{quote.itens.reduce((acc, it) => acc + it.quantidade, 0)} un</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-700">
                  <span>Subtotal dos Produtos:</span>
                  <span>{formatCurrencyBRL(quote.valor_total_geral)}</span>
                </div>
                <div className="flex justify-between text-sm font-black pt-1 border-t border-dashed border-slate-400">
                  <span>TOTAL A PAGAR:</span>
                  <span>{formatCurrencyBRL(quote.valor_total_geral)}</span>
                </div>
              </div>

              {/* Transparência Fiscal (Lei 12.741/12 & EC 132/23) */}
              {printerConfig.imprimirQuadroFiscal && (
                <div className="my-2 p-2 bg-slate-50 border border-slate-300 text-[9.5px] space-y-0.5 rounded">
                  <div className="font-bold text-black uppercase flex items-center justify-between border-b border-slate-300 pb-0.5">
                    <span>Tributos Incidentes (Lei 12.741/12)</span>
                    <ShieldCheck className="h-3 w-3 text-emerald-600 print:hidden" />
                  </div>
                  <div className="flex justify-between text-slate-700">
                    <span>Estimativa CBS (Federal):</span>
                    <span>{formatCurrencyBRL(quote.quadro_tributario_consolidado.total_cbs_reais)}</span>
                  </div>
                  <div className="flex justify-between text-slate-700">
                    <span>Estimativa IBS (Estadual/Mun.):</span>
                    <span>{formatCurrencyBRL(quote.quadro_tributario_consolidado.total_ibs_reais)}</span>
                  </div>
                  {quote.quadro_tributario_consolidado.total_ipi_reais > 0 && (
                    <div className="flex justify-between text-slate-700">
                      <span>IPI / Imposto Seletivo:</span>
                      <span>{formatCurrencyBRL(quote.quadro_tributario_consolidado.total_ipi_reais)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-black pt-0.5 border-t border-slate-300">
                    <span>Total Tributos Estimados:</span>
                    <span>
                      {formatCurrencyBRL(quote.quadro_tributario_consolidado.total_tributos_reais)} (
                      {formatPercent(quote.quadro_tributario_consolidado.carga_tributaria_efetiva_pct)})
                    </span>
                  </div>
                </div>
              )}

              {/* Pagamento Pix com QR Code Oficial */}
              <div className="mt-3 pt-2.5 border-t border-dashed border-slate-400 text-center space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider flex items-center justify-center space-x-1">
                  <QrCode className="h-3.5 w-3.5 text-emerald-600 print:hidden" />
                  <span>PAGAMENTO INSTANTÂNEO PIX</span>
                </div>

                {/* QR Code impresso no tamanho exato da bobina */}
                {printerConfig.imprimirQrCodePix && (
                  <div className="flex justify-center p-1 bg-white border border-slate-300 w-fit mx-auto rounded">
                    <canvas
                      ref={canvasRef}
                      className={printerConfig.format === '58mm' ? 'max-w-[130px] max-h-[130px]' : 'max-w-[160px] max-h-[160px]'}
                    />
                  </div>
                )}

                {qrError && <div className="text-[9px] text-rose-600">{qrError}</div>}

                {/* Dados da Chave Pix */}
                <div className="text-[10.5px] space-y-0.5">
                  <div className="flex items-center justify-center space-x-1">
                    <span className="text-slate-600">Chave:</span>
                    <span className="font-bold bg-slate-100 px-1.5 py-0.5 rounded font-mono">
                      {printerConfig.chavePix || DEFAULT_PIX_KEY}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyKey}
                      className="print:hidden text-[9px] text-emerald-600 hover:text-emerald-700 font-bold ml-1 cursor-pointer"
                    >
                      {copiedKey ? 'Copiado!' : 'Copiar'}
                    </button>
                  </div>
                  <div className="text-[9.5px] text-slate-600">
                    Beneficiário: {printerConfig.nomeFantasia || printerConfig.razaoSocial}
                  </div>
                </div>

                {/* Botão Copiar Pix Copia e Cola (Apenas na tela) */}
                <div className="print:hidden pt-1">
                  <button
                    type="button"
                    onClick={handleCopyPayload}
                    className="w-full flex items-center justify-center space-x-1.5 py-1.5 px-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold transition-colors cursor-pointer"
                  >
                    {copiedPayload ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Código Pix Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copiar Pix Copia e Cola</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Rodapé Padronizado */}
              {printerConfig.showFooter && (
                <div className="mt-3 pt-2 border-t border-dashed border-slate-400 text-center text-[8.5px] text-slate-500 space-y-0.5">
                  <div>SISTEMA MOTOR FISCAL REFORMA TRIBUTÁRIA</div>
                  <div>OBRIGADO PELA PREFERÊNCIA!</div>
                  <div className="text-[7.5px] font-mono text-slate-400 mt-1">
                    HASH: {quote.numero_orcamento}-{Date.now().toString(36).toUpperCase()}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
