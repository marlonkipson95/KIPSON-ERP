/**
 * Testes Automatizados de Vigência Temporal e Reforma Tributária (EC 132/2023)
 * Executado via `npx tsx src/utils/taxTemporalEngine.test.ts`
 */

if (typeof globalThis.localStorage === 'undefined') {
  const store: Record<string, string> = {};
  globalThis.localStorage = {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, val: string) => { store[key] = String(val); },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { Object.keys(store).forEach(k => delete store[k]); },
    key: (idx: number) => Object.keys(store)[idx] || null,
    length: 0,
  } as any;
}

import {
  getTaxRegimePhase,
  getTemporalTaxReference,
  calculateVigenciaAlerts,
  TAX_TRANSITION_PHASES,
} from './taxTemporalEngine';
import { calculateIbptEstimate, checkIbptStatus } from './ibptEngine';
import { validateAndParseIbptCsv } from './csvTaxTableImporter';
import { calculateTaxes } from './taxEngine';
import { TaxRule } from '../types';

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ PASS: ${testName}`);
  } else {
    console.error(`  ❌ FAIL: ${testName}${detail ? ` - ${detail}` : ''}`);
    process.exitCode = 1;
  }
}

console.log('\n======================================================');
console.log('🧪 INICIANDO SUÍTE DE TESTES DO MOTOR DE VIGÊNCIA FISCAL');
console.log('======================================================\n');

// --------------------------------------------------------------------
// 1. Testes de Identificação de Fase Constitucional (getTaxRegimePhase)
// --------------------------------------------------------------------
console.log('1. Testes de Identificação de Fase Constitucional:');

const f2025 = getTaxRegimePhase('2025-10-15');
assert(f2025.id === 'PRE_REFORMA_2025', '2025 identificado como Pré-Reforma');

const f2026 = getTaxRegimePhase('2026-06-01');
assert(f2026.id === 'TESTE_2026', '2026 identificado como Ano de Teste (Art. 125 ADCT)');
assert(f2026.tributos.cbs.aliquotaReferenciaPct === 0.9, '2026 CBS padrão é exatamente 0,9%');
assert(f2026.tributos.ibs.aliquotaTotalReferenciaPct === 0.1, '2026 IBS padrão é exatamente 0,1%');

const f2027 = getTaxRegimePhase('2027-01-01');
assert(f2027.id === 'CBS_PLENA_2027_2028', '2027 identificado como CBS Plena / Extinção PIS-COFINS');
assert(f2027.tributos.pis.extinto === true, '2027 PIS/COFINS devidamente extintos');

const f2029 = getTaxRegimePhase('2029-05-10');
assert(f2029.id === 'TRANSICAO_ICMS_IBS_2029_2032', '2029 identificado como Início da Transição ICMS/IBS');

const f2033 = getTaxRegimePhase('2033-01-01');
assert(f2033.id === 'REFORMA_PLENA_2033', '2033 identificado como Reforma Plena');
assert(f2033.tributos.icms.extinto === true, '2033 ICMS e ISS totalmente extintos');

// --------------------------------------------------------------------
// 2. Testes de Alíquotas e Regras Temporais (getTemporalTaxReference)
// --------------------------------------------------------------------
console.log('\n2. Testes de Alíquotas e Regras Temporais:');

// Teste em 2025: CBS/IBS não vigentes
const ref2025 = getTemporalTaxReference('2025-12-15', '8471.30.12');
assert(ref2025.cbs.aliquota === 0, '2025: CBS é 0% (não vigente)');
assert(ref2025.ibs.aliquotaTotal === 0, '2025: IBS é 0% (não vigente)');
assert(ref2025.pis.vigente === true, '2025: PIS/COFINS plenamente vigentes');

// Teste em 2026: Fase de Teste da EC 132/23
const ref2026 = getTemporalTaxReference('2026-09-10', '8471.30.12');
assert(ref2026.cbs.aliquota === 0.9, '2026: CBS de teste é 0,9%');
assert(ref2026.ibs.aliquotaTotal === 0.1, '2026: IBS de teste é 0,1%');
assert(ref2026.pis.vigente === true, '2026: PIS/COFINS vigentes (compensação)');

// Teste em 2027: CBS Plena e PIS/COFINS extintos
const ref2027 = getTemporalTaxReference('2027-02-01', '8471.30.12');
assert(ref2027.cbs.aliquota === 8.8, '2027: CBS plena em vigor (8,8%)');
assert(ref2027.ibs.aliquotaTotal === 0.1, '2027: IBS estadual/municipal continua 0,1%');
assert(ref2027.pis.extinto === true, '2027: PIS/COFINS extintos (alíquota zero)');

// Teste em 2029: Redução escalonada ICMS 90% e IBS 10%
const ref2029 = getTemporalTaxReference('2029-01-01', '8471.30.12');
assert(ref2029.icms.fatorReducaoTransicao === 0.9, '2029: Fator ICMS reduzido para 90% (Art. 129 ADCT)');
assert(ref2029.ibs.fatorTransicaoIbs === 0.1, '2029: Fator IBS iniciado em 10% (1,77%)');
assert(ref2029.ibs.aliquotaTotal === 1.77, '2029: Alíquota IBS calculada em 1,77%');

// Teste em 2033: Reforma Plena
const ref2033 = getTemporalTaxReference('2033-01-01', '8471.30.12');
assert(ref2033.cbs.aliquota === 8.8, '2033: CBS plena 8,8%');
assert(ref2033.ibs.aliquotaTotal === 17.7, '2033: IBS pleno 17,7%');
assert(ref2033.icms.fatorReducaoTransicao === 0.0, '2033: ICMS e ISS extintos (fator 0%)');

// --------------------------------------------------------------------
// 3. Testes de Imposto Seletivo (IS)
// --------------------------------------------------------------------
console.log('\n3. Testes de Imposto Seletivo (IS):');

// Cigarro (NCM 2402.20.00) em 2026: IS não começou
const isCigarro2026 = getTemporalTaxReference('2026-05-01', '2402.20.00');
assert(isCigarro2026.is.aliquotaSugerida === 0, '2026: Cigarro não tem IS antes de 2027');

// Cigarro (NCM 2402.20.00) em 2027: IS ativado (alíquota sugerida)
const isCigarro2027 = getTemporalTaxReference('2027-01-01', '2402.20.00');
assert(isCigarro2027.is.aplicavelAoNcm === true, '2027: Cigarro tem IS aplicável');
assert(isCigarro2027.is.aliquotaSugerida > 0, '2027: Cigarro tem alíquota sugerida de IS');

// Notebook (NCM 8471.30.12) em 2027: Não tem IS
const isNotebook2027 = getTemporalTaxReference('2027-01-01', '8471.30.12');
assert(isNotebook2027.is.aplicavelAoNcm === false, '2027: Notebook não tem incidência de IS');
assert(isNotebook2027.is.aliquotaSugerida === 0, '2027: Alíquota IS 0%');

// --------------------------------------------------------------------
// 4. Testes do Monitor de Vigência e Prazos (calculateVigenciaAlerts)
// --------------------------------------------------------------------
console.log('\n4. Testes do Monitor de Vigência e Prazos:');

const mockRules: TaxRule[] = [
  {
    id: 'R1_EXPIRADA',
    nome: 'Regra Antiga Expirada',
    validFrom: '2024-01-01',
    validTo: '2026-01-01',
    ativo: true,
    origemUf: 'SP',
    destinoUf: 'SP',
    tipoOperacao: 'VENDA',
    tributos: {
      icms: { aplicavel: true, aliquota: 18 },
      cbs: { aplicavel: false },
      ibs: { aplicavel: false },
    },
  },
  {
    id: 'R2_EXPIRA_EM_10_DIAS',
    nome: 'Regra Prestes a Expirar',
    validFrom: '2026-01-01',
    validTo: '2026-09-20',
    ativo: true,
    origemUf: 'SP',
    destinoUf: 'RJ',
    tipoOperacao: 'VENDA',
    tributos: {
      icms: { aplicavel: true, aliquota: 12 },
    },
  },
  {
    id: 'R3_FUTURA',
    nome: 'Regra Futura Programada Próxima',
    validFrom: '2026-09-25',
    validTo: '2027-12-31',
    ativo: true,
    origemUf: 'SP',
    destinoUf: 'SP',
    tipoOperacao: 'VENDA',
    tributos: {
      cbs: { aplicavel: true, aliquota: 0.9 },
    },
  },
];

const alerts = calculateVigenciaAlerts('2026-09-10', mockRules);

const expiradas = alerts.filter((a) => a.tipo === 'REGRA_EXPIRADA');
assert(expiradas.length === 1, 'Detectou 1 regra expirada');
assert(expiradas[0].id.includes('R1_EXPIRADA'), 'Regra expirada é R1_EXPIRADA');

const prazos = alerts.filter((a) => a.tipo === 'REGRA_EXPIRANDO');
assert(prazos.length === 1, 'Detectou 1 alerta de regra expirando');
assert(prazos[0].diasRestantes === 10, 'Prazo de 10 dias restante calculado corretamente');
assert(prazos[0].urgencia === 'NECESSARIA_15D', 'Urgência classificada como NECESSARIA_15D');

const futuras = alerts.filter((a) => a.tipo === 'REGRA_FUTURA');
assert(futuras.length === 1, 'Detectou 1 regra futura programada nos próximos 30 dias');
assert(futuras[0].id.includes('R3_FUTURA'), 'Regra futura é R3_FUTURA');

// --------------------------------------------------------------------
// 5. Testes do Módulo IBPT e Lei 12.741/12 (ibptEngine)
// --------------------------------------------------------------------
console.log('\n5. Testes de Transparência Fiscal IBPT:');

const ibptStatus = checkIbptStatus('2026-03-15');
assert(ibptStatus.status === 'VIGENTE', 'Tabela IBPT 2026.1.A considerada vigente');

const ibptCalc = calculateIbptEstimate('8471.30.12', 100.0);
assert(ibptCalc.valorTotalTributosReais > 0, 'Cálculo de tributos aproximados IBPT > 0');
assert(ibptCalc.aliquotaTotal > 0, 'Alíquota total IBPT presente');
assert(ibptCalc.chaveTabela.length > 0, 'Chave IBPT oficial vinculada ao cálculo');

// --------------------------------------------------------------------
// 6. Testes do Importador Seguro de Tabelas CSV (csvTaxTableImporter)
// --------------------------------------------------------------------
console.log('\n6. Testes do Parser e Validador de CSV:');

const validIbptCsv = `codigo;ex;tipo;descricao;nacionalfederal;importadosfederal;estadual;municipal;vigenciainicio;vigenciafim;chave;versao
84713012;0;0;Computadores portateis;13,45;15,20;18,00;0,00;2026-01-01;2026-12-31;W8Y7Z;26.1.A
24022000;0;0;Cigarros contendo tabaco;30,00;35,00;25,00;0,00;2026-01-01;2026-12-31;W8Y7Z;26.1.A`;

const ibptResult = validateAndParseIbptCsv(validIbptCsv);
assert(ibptResult.success === true, 'CSV IBPT válido aprovado pelo validador');
assert(ibptResult.validCount === 2, '2 linhas válidas importadas do CSV');
assert(ibptResult.parsedData[0].codigoNcm.replace(/\D/g, '') === '84713012', 'NCM limpo e formatado');
assert(ibptResult.parsedData[0].aliquotaNacional === 13.45, 'Vírgula decimal convertida com precisão (13,45 -> 13.45)');

const invalidCsv = `header_invalido;outro_header
12345678;teste`;
const invalidResult = validateAndParseIbptCsv(invalidCsv);
assert(invalidResult.success === false, 'CSV com cabeçalhos inválidos rejeitado');
assert(invalidResult.errors.length > 0, 'Erros de cabeçalho reportados no relatório');

// --------------------------------------------------------------------
// 7. Teste de Apuração Completa pelo Motor Central (calculateTaxes)
// --------------------------------------------------------------------
console.log('\n7. Testes de Apuração no Motor Central (calculateTaxes):');

const taxCalc2026 = calculateTaxes({
  originState: 'SP',
  destinationState: 'SP',
  ncm: '8471.30.12',
  operationType: 'VENDA',
  consumerFinal: true,
  isContribuinteIcms: false,
  date: '2026-09-10',
  values: {
    valorOperacao: 1000.0,
    quantidade: 1,
  },
});

assert(taxCalc2026.cbs.aliquota === 0.9, 'calculateTaxes 2026: CBS alíquota é 0,9%');
assert(taxCalc2026.cbs.valor === 9.0, 'calculateTaxes 2026: CBS valor é R$ 9,00');
assert(taxCalc2026.ibs.aliquota === 0.1, 'calculateTaxes 2026: IBS alíquota é 0,1%');
assert(taxCalc2026.ibs.valor === 1.0, 'calculateTaxes 2026: IBS valor é R$ 1,00');
assert(taxCalc2026.ibpt !== undefined, 'calculateTaxes: Estimativa IBPT gerada');

const taxCalc2033 = calculateTaxes({
  originState: 'SP',
  destinationState: 'SP',
  ncm: '8471.30.12',
  operationType: 'VENDA',
  consumerFinal: true,
  isContribuinteIcms: false,
  date: '2033-01-01',
  values: {
    valorOperacao: 1000.0,
    quantidade: 1,
  },
});

assert(taxCalc2033.cbs.aliquota === 8.8, 'calculateTaxes 2033: CBS é 8,8%');
assert(taxCalc2033.ibs.aliquota === 17.7, 'calculateTaxes 2033: IBS é 17,7%');
assert(taxCalc2033.icms.valor === 0, 'calculateTaxes 2033: ICMS extinto (R$ 0,00)');
assert(taxCalc2033.pis.valor === 0, 'calculateTaxes 2033: PIS extinto (R$ 0,00)');
assert(taxCalc2033.cofins.valor === 0, 'calculateTaxes 2033: COFINS extinto (R$ 0,00)');

console.log('\n======================================================');
console.log(`📊 RESUMO: ${passedTests}/${totalTests} TESTES PASSARAM COM SUCESSO!`);
console.log('======================================================\n');
