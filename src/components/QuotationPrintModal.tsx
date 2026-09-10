import React from 'react';
import { OrcamentoDetalhado, FiscalCompany } from '../types';
import { storageService } from '../services/storageService';
import { formatCurrencyBRL, formatPercent } from '../utils/calculator';
import {
  Printer,
  X,
  Building2,
  Calendar,
  FileText,
  User,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

interface QuotationPrintModalProps {
  quote: OrcamentoDetalhado;
  isOpen: boolean;
  onClose: () => void;
}

export const QuotationPrintModal: React.FC<QuotationPrintModalProps> = ({
  quote,
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const company: FiscalCompany = storageService.loadCompanyConfig();
  const printConfig = storageService.loadPrintConfig();

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
    >
      {/* Botões de Ação na Tela (Ocultados na Impressão via print:hidden) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[95vh] overflow-hidden">
        
        <div className="print:hidden px-6 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 shrink-0">
          <div className="flex items-center space-x-2">
            <Printer className="w-5 h-5 text-emerald-500" />
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              Visualização de Impressão A4 do Orçamento
            </h3>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="flex items-center space-x-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / Salvar PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Folha A4 Imprimível */}
        <div className="overflow-y-auto p-4 sm:p-8 flex justify-center bg-slate-100 dark:bg-slate-950/50 print:p-0 print:bg-white print:overflow-visible">
          <div
            id="folha-orcamento-a4"
            className="w-full max-w-[210mm] min-h-[297mm] bg-white text-slate-900 p-8 shadow-lg print:shadow-none print:p-0 rounded-xl print:rounded-none flex flex-col justify-between border border-slate-200 print:border-none font-sans text-xs"
          >
            <div>
              {/* 1. CABEÇALHO DA EMPRESA EMISSORA */}
              <div className="border-b-2 border-slate-900 pb-4 mb-4 flex flex-col sm:flex-row justify-between items-start gap-4">
                <div className="flex items-start space-x-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-xl shrink-0">
                    {company.nomeFantasia ? company.nomeFantasia.slice(0, 2).toUpperCase() : 'KP'}
                  </div>
                  <div>
                    <h2 className="text-base font-black text-slate-900 uppercase tracking-tight">
                      {company.razaoSocial}
                    </h2>
                    {company.nomeFantasia && (
                      <div className="text-xs font-bold text-slate-700">
                        {company.nomeFantasia}
                      </div>
                    )}
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      CNPJ: <strong className="font-mono">{company.cnpj}</strong>
                      {company.inscricaoEstadual && <span> • IE: <strong className="font-mono">{company.inscricaoEstadual}</strong></span>}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {company.logradouro ? `${company.logradouro}, ${company.numero || 's/n'} - ${company.bairro || ''} - ${company.municipio}/${company.uf}` : `${company.municipio} - ${company.uf}`}
                      {company.telefone && <span> • Tel: {company.telefone}</span>}
                      {company.email && <span> • E-mail: {company.email}</span>}
                    </div>
                  </div>
                </div>

                {/* Bloco de Identificação do Orçamento */}
                <div className="text-right sm:self-auto self-end bg-slate-50 p-3 rounded-xl border border-slate-200 shrink-0">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Proposta Comercial</span>
                  <div className="text-base font-black font-mono text-emerald-700">
                    {quote.numero_orcamento}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1">
                    Emissão: <strong>{new Date(quote.data_emissao).toLocaleDateString('pt-BR')}</strong>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Validade: <strong>{quote.dataValidade ? new Date(quote.dataValidade).toLocaleDateString('pt-BR') : `${quote.validadeDias || 15} dias`}</strong>
                  </div>
                </div>
              </div>

              {/* TARJA LEGAL OBRIGATÓRIA (SEÇÃO 1 E 21) */}
              <div className="mb-4 py-1.5 px-3 bg-amber-50 border border-amber-300 rounded-lg text-center text-[10px] font-bold text-amber-900 uppercase tracking-wider">
                SIMULAÇÃO / ORÇAMENTO — NÃO É DOCUMENTO FISCAL • NÃO GERA BAIXA DE ESTOQUE
              </div>

              {/* 2. DADOS DO CLIENTE */}
              <div className="mb-4 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider block mb-1.5">
                  Dados do Cliente / Destinatário
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500 text-[11px]">Nome / Razão Social: </span>
                    <strong className="text-slate-900">{quote.cliente}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">CPF / CNPJ: </span>
                    <strong className="font-mono text-slate-900">{quote.clienteCpfCnpj || 'Não informado'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">Endereço: </span>
                    <span className="text-slate-800">{quote.clienteEndereco || `${quote.clienteUf || 'SP'}`}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">Contato: </span>
                    <span className="text-slate-800">{quote.clienteTelefone || ''} {quote.clienteEmail ? `• ${quote.clienteEmail}` : ''}</span>
                  </div>
                </div>
              </div>

              {/* 3. TABELA DE PRODUTOS / ITENS */}
              <div className="mb-4">
                <table className="w-full text-left text-xs border border-slate-300">
                  <thead className="bg-slate-100 border-b border-slate-300 text-slate-800 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-2.5 border-r border-slate-300">Item</th>
                      <th className="py-2 px-2.5 border-r border-slate-300">SKU</th>
                      <th className="py-2 px-3 border-r border-slate-300">Descrição dos Produtos</th>
                      <th className="py-2 px-2 text-center border-r border-slate-300">NCM</th>
                      <th className="py-2 px-2.5 text-center border-r border-slate-300">Qtd</th>
                      <th className="py-2 px-2.5 text-right border-r border-slate-300">Preço Unit.</th>
                      <th className="py-2 px-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {quote.itens.map((it, idx) => (
                      <tr key={it.id || idx} className="hover:bg-slate-50">
                        <td className="py-2 px-2.5 text-center border-r border-slate-200 font-mono text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-2.5 border-r border-slate-200 font-mono text-[11px] font-semibold">
                          {it.sku}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-200 font-medium">
                          {it.descricao}
                        </td>
                        <td className="py-2 px-2 text-center border-r border-slate-200 font-mono text-[10px]">
                          {it.ncm}
                        </td>
                        <td className="py-2 px-2.5 text-center border-r border-slate-200 font-mono font-bold">
                          {it.quantidade}
                        </td>
                        <td className="py-2 px-2.5 text-right border-r border-slate-200 font-mono">
                          {formatCurrencyBRL(it.preco_unitario)}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono font-bold text-slate-900">
                          {formatCurrencyBRL(it.subtotal || it.quantidade * it.preco_unitario)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 4. TOTAIS & QUADRO FINANCEIRO */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                {/* Condições Comerciais */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                  <span className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                    Condições Comerciais
                  </span>
                  <div>
                    <span className="text-slate-500 text-[11px]">Forma de Pagamento: </span>
                    <strong className="text-slate-800">{quote.condicoesPagamento || 'A combinar'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">Vendedor Responsável: </span>
                    <strong className="text-slate-800">{quote.vendedor || 'Comercial'}</strong>
                  </div>
                  {quote.observacoes && (
                    <div className="mt-2 pt-2 border-t border-slate-200 text-[11px] text-slate-600">
                      <strong>Observações:</strong> {quote.observacoes}
                    </div>
                  )}
                </div>

                {/* Resumo Financeiro */}
                <div className="p-3 bg-slate-100 rounded-xl border border-slate-300 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal dos Produtos:</span>
                    <span className="font-mono font-semibold">
                      {formatCurrencyBRL(quote.subtotalGeral || quote.valor_total_geral)}
                    </span>
                  </div>
                  {quote.descontoTotal && quote.descontoTotal > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Desconto Especial:</span>
                      <span className="font-mono font-semibold">
                        - {formatCurrencyBRL(quote.descontoTotal)}
                      </span>
                    </div>
                  )}
                  {quote.freteTotal && quote.freteTotal > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Frete / Transporte:</span>
                      <span className="font-mono font-semibold">
                        + {formatCurrencyBRL(quote.freteTotal)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-300">
                    <span>VALOR TOTAL GERAL:</span>
                    <span className="font-mono text-emerald-700">
                      {formatCurrencyBRL(quote.valor_total_geral)}
                    </span>
                  </div>
                  <div className="text-[9px] text-slate-500 text-right">
                    Tributos estimados (CBS/IBS/IPI): {formatCurrencyBRL(quote.quadro_tributario_consolidado.total_tributos_reais)} ({formatPercent(quote.quadro_tributario_consolidado.carga_tributaria_efetiva_pct)})
                  </div>
                </div>
              </div>
            </div>

            {/* 5. RODAPÉ E ASSINATURA */}
            <div className="pt-8 border-t border-slate-300 mt-6">
              <div className="grid grid-cols-2 gap-8 text-center text-[10px] text-slate-500 mb-4">
                <div>
                  <div className="border-b border-slate-400 pb-1 mb-1 font-bold text-slate-800">
                    {company.razaoSocial}
                  </div>
                  <span>Emissor Responsável</span>
                </div>
                <div>
                  <div className="border-b border-slate-400 pb-1 mb-1 font-bold text-slate-800">
                    {quote.cliente}
                  </div>
                  <span>De Acordo do Cliente</span>
                </div>
              </div>

              <div className="text-[9px] text-center text-slate-400 flex items-center justify-between border-t border-slate-200 pt-2">
                <span>KIPSON ERP 1.0 — Gestão Comercial e Fiscal Inteligente</span>
                <span>Documento emitido eletronicamente em {new Date().toLocaleString('pt-BR')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
