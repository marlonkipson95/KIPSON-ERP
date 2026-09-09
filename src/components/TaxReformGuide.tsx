import React from 'react';
import {
  BookOpen,
  Scale,
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  Percent,
  Calculator,
  ArrowRight,
} from 'lucide-react';

export const TaxReformGuide: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex items-center space-x-3 mb-2">
          <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
            <Scale className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Guia Prático: A Nova Reforma Tributária Brasileira (EC 132/2023)
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Entenda como a CBS, o IBS e o IPI/IS transformam a precificação, a não-cumulatividade e a formação de preço.
            </p>
          </div>
        </div>
      </div>

      {/* Grid de 3 pilares principais */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* CBS */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-mono text-xs font-bold border border-amber-300 dark:border-amber-800">
                CBS (Federal)
              </span>
              <span className="text-xs text-slate-400">Alíquota Ref: ~8,8%</span>
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              Contribuição sobre Bens e Serviços
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Substitui integralmente os tributos federais <strong>PIS</strong>, <strong>COFINS</strong> e parte do <strong>IPI</strong>.
              Arrecadada pela Receita Federal, é 100% não-cumulativa, permitindo crédito imediato sobre todas as aquisições corporativas.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
            Base legal: Art. 195 da CF e LC de Regulamentação.
          </div>
        </div>

        {/* IBS */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="px-2.5 py-1 rounded-md bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300 font-mono text-xs font-bold border border-indigo-300 dark:border-indigo-800">
                IBS (Subnacional)
              </span>
              <span className="text-xs text-slate-400">Alíquota Ref: ~17,7%</span>
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              Imposto sobre Bens e Serviços
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Substitui o <strong>ICMS</strong> (estadual) e o <strong>ISS</strong> (municipal).
              Gerido pelo Comitê Gestor do IBS, com cobrança no princípio do destino (onde o bem ou serviço é consumido),
              eliminando a guerra fiscal entre estados.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
            Alíquota padrão combinada (CBS + IBS) estimada em ~26,5%.
          </div>
        </div>

        {/* IPI & IS */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="px-2.5 py-1 rounded-md bg-purple-100 dark:bg-purple-950/50 text-purple-800 dark:text-purple-300 font-mono text-xs font-bold border border-purple-300 dark:border-purple-800">
                IPI / IS (Seletivo)
              </span>
              <span className="text-xs text-slate-400">Variável por NCM</span>
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              Imposto Seletivo & IPI Residual
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              O <strong>Imposto Seletivo ("Imposto do Pecado")</strong> incide sobre produtos prejudiciais à saúde humana
              ou ao meio ambiente (bebidas alcoólicas, cigarros, veículos automotores, mineração). O IPI permanece apenas
              para preservar a competitividade da Zona Franca de Manaus.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
            Regra monofásica de extrafiscalidade.
          </div>
        </div>
      </div>

      {/* Regimes Diferenciados */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center space-x-2">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span>Regimes Especiais e Reduções de Alíquota Previstos</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60">
            <div className="font-bold text-emerald-800 dark:text-emerald-300 text-sm mb-1">
              Alíquota Zero (Isenção 100%)
            </div>
            <p className="text-slate-600 dark:text-slate-400">
              <strong>Cesta Básica Nacional de Alimentos:</strong> arroz, feijão, leite, pão comum, café, etc.
              Zero de CBS e IBS, garantindo preço acessível à população.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-sky-50/50 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-800/60">
            <div className="font-bold text-sky-800 dark:text-sky-300 text-sm mb-1">
              Redução de 60% (Alíquota Efetiva ~10,6%)
            </div>
            <p className="text-slate-600 dark:text-slate-400">
              Medicamentos, serviços de saúde, educação, produtos agropecuários, insumos e alimentos industrializados.
              CBS efetiva de ~3,52% e IBS efetivo de ~7,08%.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60">
            <div className="font-bold text-slate-800 dark:text-slate-200 text-sm mb-1">
              Regime Geral Padrão (26,5%)
            </div>
            <p className="text-slate-600 dark:text-slate-400">
              Aplica-se à maioria das mercadorias, eletrônicos, bens de consumo e serviços em geral.
              CBS 8,8% + IBS 17,7% = 26,5% total.
            </p>
          </div>
        </div>
      </div>

      {/* Como funciona o Markup por Dentro */}
      <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 p-6 shadow-xl">
        <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
          <Calculator className="h-4 w-4" />
          <span>Matemática Fiscal: A Fórmula do Markup por Dentro</span>
        </div>
        <h3 className="text-base sm:text-lg font-bold text-white mb-2">
          Por que não basta simplesmente somar os impostos e a margem de lucro ao custo?
        </h3>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
          Na legislação brasileira e no conceito contábil de formação de preço (markup divisor),
          tanto os impostos sobre o faturamento quanto a margem de lucro incidem sobre o <strong>preço de venda final (receita bruta)</strong>,
          e não apenas sobre o custo de compra.
        </p>

        <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs sm:text-sm text-emerald-300 space-y-1">
          <div>Preço de Venda = Custo Líquido / (1 - (Alíquota Total Impostos + Margem Lucro Desejada))</div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300">
          <div className="p-3 bg-slate-800/60 rounded-lg">
            <div className="font-bold text-white mb-1">Exemplo Prático:</div>
            <div>• Custo Líquido = R$ 100,00</div>
            <div>• Impostos Totais (CBS+IBS) = 26,5% (0,265)</div>
            <div>• Margem Desejada = 20,0% (0,200)</div>
            <div>• Divisor = 1 - (0,265 + 0,200) = 0,535</div>
            <div className="font-bold text-emerald-400 mt-1">Preço Final = 100 / 0,535 = R$ 186,92</div>
          </div>

          <div className="p-3 bg-slate-800/60 rounded-lg">
            <div className="font-bold text-white mb-1">Comprovação dos Números:</div>
            <div>• Venda Bruta: R$ 186,92 (100%)</div>
            <div>• CBS (8,8%): R$ 16,45</div>
            <div>• IBS (17,7%): R$ 33,08</div>
            <div>• Custo da mercadoria: R$ 100,00</div>
            <div className="font-bold text-emerald-400 mt-1">Lucro Líquido Real: R$ 37,38 (exatos 20%)</div>
          </div>
        </div>
      </div>
    </div>
  );
};
