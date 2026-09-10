import { NfeParsedData, NfeItemImportado, XmlParseResult, TributacaoIdentificadaXml, BadgeOrigemFiscal, NfeDocumentStored } from '../types';
import { formatNcm, normalizeNcm } from '../data/ncms';
import { round2 } from './calculator';
import { evaluateItemTax, CURRENT_TAX_VERSION, calculateTaxes } from './taxEngine';

/**
 * Função utilitária para extrair texto de elemento XML com fallback seguro
 */
function getTagText(parent: Element | Document, tagName: string): string {
  // Procura por tagName ignorando namespace se necessário
  const el = parent.getElementsByTagName(tagName)[0];
  if (el && el.textContent) {
    return el.textContent.trim();
  }
  // Tenta querySelector case-insensitive ou com namespace
  const allElements = parent.getElementsByTagName('*');
  for (let i = 0; i < allElements.length; i++) {
    const item = allElements[i];
    const localName = item.localName || item.nodeName.split(':').pop();
    if (localName?.toLowerCase() === tagName.toLowerCase()) {
      return item.textContent ? item.textContent.trim() : '';
    }
  }
  return '';
}

/**
 * Função utilitária para converter valor de tag em número float seguro
 */
function getTagNumber(parent: Element | Document, tagName: string, defaultValue = 0): number {
  const text = getTagText(parent, tagName);
  if (!text) return defaultValue;
  const num = parseFloat(text.replace(',', '.'));
  return isNaN(num) ? defaultValue : num;
}

/**
 * Analisa e valida uma string XML de Nota Fiscal Eletrônica (NF-e modelo 55 ou NFC-e modelo 65)
 */
export function parseNfeXml(xmlString: string): XmlParseResult {
  if (!xmlString || typeof xmlString !== 'string' || xmlString.trim().length === 0) {
    return {
      success: false,
      errorMessage:
        'Arquivo XML vazio ou não informado. Por favor, selecione um arquivo XML de Nota Fiscal (NF-e/NFC-e).',
    };
  }

  // 1. Parsing com DOMParser
  const parser = new DOMParser();
  let xmlDoc: Document;
  try {
    xmlDoc = parser.parseFromString(xmlString, 'text/xml');
  } catch (err: any) {
    return {
      success: false,
      errorMessage: `Erro de sintaxe no documento XML: ${err?.message || 'Arquivo corrompido'}. Certifique-se de selecionar um XML válido.`,
    };
  }

  // Verifica erro nativo de parsing do browser
  const parserError = xmlDoc.getElementsByTagName('parsererror')[0];
  if (parserError) {
    return {
      success: false,
      errorMessage:
        'Estrutura XML inválida ou malformada. Verifique se o arquivo não foi corrompido ou cortado.',
    };
  }

  // 2. Validação de formato NF-e / NFC-e padrão SEFAZ
  // Procura pelas tags fundamentais de NF-e: infNFe, NFe ou nfeProc
  const infNFeElement =
    xmlDoc.getElementsByTagName('infNFe')[0] ||
    xmlDoc.querySelector('infNFe') ||
    xmlDoc.getElementsByTagName('NFe')[0];

  if (!infNFeElement) {
    return {
      success: false,
      errorMessage:
        'O arquivo selecionado NÃO é um XML padrão de Nota Fiscal Eletrônica da SEFAZ (faltam tags <infNFe> ou <NFe>). Por favor, forneça um arquivo XML de NF-e (modelo 55) ou NFC-e (modelo 65) válido.',
    };
  }

  // Extrai Chave de Acesso (atributo Id de infNFe, ex: "NFe352401...")
  let chaveAcesso = infNFeElement.getAttribute('Id') || '';
  chaveAcesso = chaveAcesso.replace(/^NFe/i, '');

  // Dados de Identificação (<ide>)
  const ideEl = xmlDoc.getElementsByTagName('ide')[0];
  const numeroNF = ideEl ? getTagText(ideEl, 'nNF') : 'S/N';
  const serie = ideEl ? getTagText(ideEl, 'serie') : '1';
  const modelo = ideEl ? getTagText(ideEl, 'mod') : '55';
  const dataEmissaoRaw = ideEl ? getTagText(ideEl, 'dhEmi') || getTagText(ideEl, 'dEmi') : '';
  const dataSaidaEntradaRaw = ideEl ? getTagText(ideEl, 'dhSaiEnt') || getTagText(ideEl, 'dSaiEnt') : '';
  const naturezaOperacao = ideEl ? getTagText(ideEl, 'natOp') : 'Venda de Mercadoria';
  const tipoOperacao = ideEl ? getTagText(ideEl, 'tpNF') : '1';
  const finalidade = ideEl ? getTagText(ideEl, 'finNFe') : '1';
  const tpAmb = ideEl ? getTagText(ideEl, 'tpAmb') : '1';
  const ambiente: 'PRODUCAO' | 'HOMOLOGACAO' = tpAmb === '2' ? 'HOMOLOGACAO' : 'PRODUCAO';
  const versaoXml = infNFeElement.getAttribute('versao') || getTagText(xmlDoc, 'versao') || '4.00';

  // Protocolo de Autorização se presente (<protNFe><infProt><nProt>)
  const infProtEl = xmlDoc.getElementsByTagName('infProt')[0];
  const protocolo = infProtEl ? getTagText(infProtEl, 'nProt') : '';

  // Formatação amigável da data de emissão
  let dataEmissao = dataEmissaoRaw;
  if (dataEmissaoRaw) {
    try {
      const d = new Date(dataEmissaoRaw);
      if (!isNaN(d.getTime())) {
        dataEmissao = d.toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      }
    } catch {
      dataEmissao = dataEmissaoRaw;
    }
  }

  // Dados do Emitente (<emit>)
  const emitEl = xmlDoc.getElementsByTagName('emit')[0];
  const emitCnpj = emitEl ? getTagText(emitEl, 'CNPJ') || getTagText(emitEl, 'CPF') : '';
  const emitRazao = emitEl ? getTagText(emitEl, 'xNome') : 'Emitente não identificado';
  const emitFantasia = emitEl ? getTagText(emitEl, 'xFant') : '';
  const emitIe = emitEl ? getTagText(emitEl, 'IE') : '';
  const emitCrt = emitEl ? getTagText(emitEl, 'CRT') : '3';
  const enderEmit = emitEl ? emitEl.getElementsByTagName('enderEmit')[0] : null;
  const emitUf = enderEmit ? getTagText(enderEmit, 'UF') : '';
  const emitMun = enderEmit ? getTagText(enderEmit, 'xMun') : '';
  const emitLgr = enderEmit ? getTagText(enderEmit, 'xLgr') : '';
  const emitNro = enderEmit ? getTagText(enderEmit, 'nro') : '';
  const emitBairro = enderEmit ? getTagText(enderEmit, 'xBairro') : '';
  const emitEndereco = [emitLgr, emitNro, emitBairro].filter(Boolean).join(', ');

  // Dados do Destinatário (<dest>)
  const destEl = xmlDoc.getElementsByTagName('dest')[0];
  const destCnpjCpf = destEl ? getTagText(destEl, 'CNPJ') || getTagText(destEl, 'CPF') : '';
  const destRazao = destEl ? getTagText(destEl, 'xNome') : 'Consumidor / Destinatário';
  const destIe = destEl ? getTagText(destEl, 'IE') : '';
  const enderDest = destEl ? destEl.getElementsByTagName('enderDest')[0] : null;
  const destUf = enderDest ? getTagText(enderDest, 'UF') : '';
  const destMun = enderDest ? getTagText(enderDest, 'xMun') : '';
  const destLgr = enderDest ? getTagText(enderDest, 'xLgr') : '';
  const destNro = enderDest ? getTagText(enderDest, 'nro') : '';
  const destBairro = enderDest ? getTagText(enderDest, 'xBairro') : '';
  const destEndereco = [destLgr, destNro, destBairro].filter(Boolean).join(', ');

  // Dados de Transporte (<transp>)
  const transpEl = xmlDoc.getElementsByTagName('transp')[0];
  const modFrete = transpEl ? getTagText(transpEl, 'modFrete') : '9';
  const transportaEl = transpEl ? transpEl.getElementsByTagName('transporta')[0] : null;
  const transportadoraNome = transportaEl ? getTagText(transportaEl, 'xNome') : '';
  const transportadoraCnpj = transportaEl
    ? getTagText(transportaEl, 'CNPJ') || getTagText(transportaEl, 'CPF')
    : '';
  const transportadoraUf = transportaEl ? getTagText(transportaEl, 'UF') : '';
  const veicTranspEl = transpEl ? transpEl.getElementsByTagName('veicTransp')[0] : null;
  const veicPlaca = veicTranspEl ? getTagText(veicTranspEl, 'placa') : '';
  const volEl = transpEl ? transpEl.getElementsByTagName('vol')[0] : null;
  const transVolumes = volEl ? getTagNumber(volEl, 'qVol', 0) : 0;
  const transPeso = volEl ? getTagNumber(volEl, 'pesoB', getTagNumber(volEl, 'pesoL', 0)) : 0;

  // Informações Adicionais (<infAdic>)
  const infAdicEl = xmlDoc.getElementsByTagName('infAdic')[0];
  const infCpl = infAdicEl ? getTagText(infAdicEl, 'infCpl') : '';
  const infAdFisco = infAdicEl ? getTagText(infAdicEl, 'infAdFisco') : '';

  // 3. Processamento de Itens (<det>)
  const detList = xmlDoc.getElementsByTagName('det');
  if (!detList || detList.length === 0) {
    return {
      success: false,
      errorMessage:
        'Nota Fiscal sem itens ou produtos encontrados (tag <det> vazia). Certifique-se de que a NF-e contém produtos faturados.',
    };
  }

  const itens: NfeItemImportado[] = [];

  for (let i = 0; i < detList.length; i++) {
    const det = detList[i];
    const nItem = parseInt(det.getAttribute('nItem') || `${i + 1}`, 10);
    const prodEl = det.getElementsByTagName('prod')[0];

    if (!prodEl) continue;

    const codigo = getTagText(prodEl, 'cProd') || `ITEM-${nItem}`;
    const descricao = getTagText(prodEl, 'xProd') || `Item ${nItem}`;
    const ncmBruto = getTagText(prodEl, 'NCM') || '00000000';
    const ncmClean = normalizeNcm(ncmBruto);
    const ncmFormatado = formatNcm(ncmClean);
    const cfop = getTagText(prodEl, 'CFOP') || '';
    const unidade = getTagText(prodEl, 'uCom') || 'UN';
    const quantidade = getTagNumber(prodEl, 'qCom', 1);
    const valorUnitario = getTagNumber(prodEl, 'vUnCom', 0);
    const valorTotal = getTagNumber(prodEl, 'vProd', quantidade * valorUnitario);
    const valorFrete = getTagNumber(prodEl, 'vFrete', 0);
    const valorDesconto = getTagNumber(prodEl, 'vDesc', 0);
    const valorOutros = getTagNumber(prodEl, 'vOutro', 0);

    // Impostos em <imposto>
    const impostoEl = det.getElementsByTagName('imposto')[0];
    let icmsBase = 0;
    let icmsAliquota = 0;
    let icmsValor = 0;
    let pisValor = 0;
    let cofinsValor = 0;
    let ipiValor = 0;
    let ipiAliquotaNota = 0;

    // Tags nativas da Reforma Tributária se já existirem no XML (NT SEFAZ)
    let cbsAliquotaXml: number | null = null;
    let cbsValorXml: number | null = null;
    let ibsAliquotaXml: number | null = null;
    let ibsValorXml: number | null = null;

    if (impostoEl) {
      // 1. ICMS
      const icmsEl = impostoEl.getElementsByTagName('ICMS')[0];
      if (icmsEl) {
        icmsBase = getTagNumber(icmsEl, 'vBC', 0);
        icmsAliquota = getTagNumber(icmsEl, 'pICMS', 0);
        icmsValor = getTagNumber(icmsEl, 'vICMS', 0);
      }

      // 2. PIS
      const pisEl = impostoEl.getElementsByTagName('PIS')[0];
      if (pisEl) {
        pisValor = getTagNumber(pisEl, 'vPIS', 0);
      }

      // 3. COFINS
      const cofinsEl = impostoEl.getElementsByTagName('COFINS')[0];
      if (cofinsEl) {
        cofinsValor = getTagNumber(cofinsEl, 'vCOFINS', 0);
      }

      // 4. IPI
      const ipiEl = impostoEl.getElementsByTagName('IPI')[0];
      if (ipiEl) {
        ipiValor = getTagNumber(ipiEl, 'vIPI', 0);
        ipiAliquotaNota = getTagNumber(ipiEl, 'pIPI', 0);
      }

      // 5. Verifica se o XML já contém tags de CBS da Reforma Tributária (ex: <CBS>, <gCBS>)
      const cbsEl =
        impostoEl.getElementsByTagName('CBS')[0] ||
        impostoEl.getElementsByTagName('gCBS')[0] ||
        det.getElementsByTagName('CBS')[0];
      if (cbsEl) {
        const pCbs = getTagNumber(cbsEl, 'pCBS', -1);
        if (pCbs >= 0) {
          cbsAliquotaXml = pCbs;
        }
        const vCbs = getTagNumber(cbsEl, 'vCBS', -1);
        if (vCbs >= 0) {
          cbsValorXml = vCbs;
        }
      }

      // 6. Verifica se o XML já contém tags de IBS da Reforma Tributária (ex: <IBS>, <gIBS>)
      const ibsEl =
        impostoEl.getElementsByTagName('IBS')[0] ||
        impostoEl.getElementsByTagName('gIBS')[0] ||
        det.getElementsByTagName('IBS')[0];
      if (ibsEl) {
        const pIbs = getTagNumber(ibsEl, 'pIBS', -1);
        if (pIbs >= 0) {
          ibsAliquotaXml = pIbs;
        }
        const vIbs = getTagNumber(ibsEl, 'vIBS', -1);
        if (vIbs >= 0) {
          ibsValorXml = vIbs;
        }
      }
    }

    // CST e cClassTrib se presentes
    const cst =
      impostoEl?.getElementsByTagName('CST')[0]?.textContent?.trim() ||
      impostoEl?.getElementsByTagName('CSOSN')[0]?.textContent?.trim() ||
      '';
    const cClassTrib =
      impostoEl?.getElementsByTagName('cClassTrib')[0]?.textContent?.trim() ||
      det.getElementsByTagName('cClassTrib')[0]?.textContent?.trim() ||
      '';

    // Créditos fiscais recuperáveis na entrada (PIS + COFINS + ICMS se aplicável)
    const totalTributosRecuperaveis = round2(pisValor + cofinsValor + icmsValor);

    // Custo líquido unitário: (vProd + Frete + Outros - Desconto - Créditos) / Quantidade
    const custoLiquidoTotal = Math.max(
      0,
      valorTotal + valorFrete + valorOutros - valorDesconto - totalTributosRecuperaveis
    );
    const custoLiquidoCalculado = quantidade > 0 ? round2(custoLiquidoTotal / quantidade) : valorUnitario;

    // Avalia a tributação de forma estruturada e auditável
    const taxEval = evaluateItemTax({
      itemValue: valorTotal,
      quantity: quantidade,
      ncm: ncmClean,
      cst,
      cClassTrib,
      xmlCbsRate: cbsAliquotaXml,
      xmlCbsAmount: cbsValorXml,
      xmlIbsRate: ibsAliquotaXml,
      xmlIbsAmount: ibsValorXml,
      xmlIpiRate: ipiAliquotaNota > 0 ? ipiAliquotaNota : (ipiValor > 0 ? 5.0 : null),
      xmlIpiAmount: ipiValor > 0 ? ipiValor : null,
      referenceVersion: CURRENT_TAX_VERSION,
    });

    const badgeOrigem: BadgeOrigemFiscal =
      taxEval.source === 'XML'
        ? 'DADOS_XML'
        : taxEval.source === 'PROJECTION'
        ? 'PROJECAO_PARAMETROS'
        : 'NAO_IDENTIFICADO';

    const taxResult = calculateTaxes({
      originState: emitUf || 'SP',
      destinationState: destUf || 'SP',
      ncm: ncmClean,
      cfop,
      operationType: 'COMPRA',
      consumerFinal: false,
      isContribuinteIcms: true,
      values: {
        valorOperacao: valorTotal,
        valorFrete,
        valorDesconto,
        valorOutrasDespesas: valorOutros,
      },
      cst: cst || undefined,
      cClassTrib: cClassTrib || undefined,
      date: dataEmissao ? dataEmissao.split('T')[0] : undefined,
    });

    itens.push({
      itemNumero: nItem,
      codigo,
      descricao,
      ncm: ncmClean,
      ncmFormatado,
      cfop,
      unidade,
      quantidade,
      valorUnitario: round2(valorUnitario),
      valorTotal: round2(valorTotal),
      valorFrete: round2(valorFrete),
      valorDesconto: round2(valorDesconto),
      valorOutros: round2(valorOutros),
      tributosNota: {
        icmsBase: round2(icmsBase),
        icmsAliquota: round2(icmsAliquota),
        icmsValor: round2(icmsValor),
        pisValor: round2(pisValor),
        cofinsValor: round2(cofinsValor),
        ipiValor: round2(ipiValor),
        totalTributosRecuperaveis: round2(totalTributosRecuperaveis),
      },
      sugestaoReforma: {
        aliquota_cbs_pct: taxEval.cbsRate,
        aliquota_ibs_pct: taxEval.ibsRate,
        aliquota_ipi_pct: taxEval.ipiRate,
        categoria: taxEval.regimeLabel,
        regime: taxEval.regime,
      },
      tributacaoIdentificada: {
        origem: taxEval.source,
        origemBadge: badgeOrigem,
        descricaoIdentificacao: taxEval.notes,
        aliquota_cbs_pct: taxEval.cbsRate,
        valor_cbs_estimado: taxEval.cbsAmount,
        aliquota_ibs_pct: taxEval.ibsRate,
        valor_ibs_estimado: taxEval.ibsAmount,
        aliquota_ipi_pct: taxEval.ipiRate,
        valor_ipi_estimado: taxEval.ipiAmount,
        regime: taxEval.regime,
        regimeLabel: taxEval.regimeLabel,
        isEstimated: taxEval.isEstimated,
        legalBasis: taxEval.legalBasis,
        ruleVersion: taxEval.ruleVersion,
      },
      taxResult,
      custoLiquidoCalculado,
    });
  }

  // Totais da Nota (<total><ICMSTot>)
  const totalEl = xmlDoc.getElementsByTagName('total')[0];
  const icmsTotEl = totalEl ? totalEl.getElementsByTagName('ICMSTot')[0] : null;

  const valorProdutos = icmsTotEl
    ? getTagNumber(icmsTotEl, 'vProd', 0)
    : round2(itens.reduce((acc, it) => acc + it.valorTotal, 0));

  const valorNota = icmsTotEl
    ? getTagNumber(icmsTotEl, 'vNF', 0)
    : valorProdutos;

  const valorFrete = icmsTotEl ? getTagNumber(icmsTotEl, 'vFrete', 0) : 0;
  const valorDesconto = icmsTotEl ? getTagNumber(icmsTotEl, 'vDesc', 0) : 0;
  const totalICMS = icmsTotEl ? getTagNumber(icmsTotEl, 'vICMS', 0) : 0;
  const totalPIS = icmsTotEl ? getTagNumber(icmsTotEl, 'vPIS', 0) : 0;
  const totalCOFINS = icmsTotEl ? getTagNumber(icmsTotEl, 'vCOFINS', 0) : 0;
  const totalIPI = icmsTotEl ? getTagNumber(icmsTotEl, 'vIPI', 0) : 0;
  const totalCreditosRecuperaveis = round2(totalPIS + totalCOFINS + totalICMS);

  // Consolidação da identificação de CBS e IBS da Reforma
  const totalCbsEstimado = round2(
    itens.reduce((acc, it) => acc + (it.tributacaoIdentificada?.valor_cbs_estimado || 0), 0)
  );
  const totalIbsEstimado = round2(
    itens.reduce((acc, it) => acc + (it.tributacaoIdentificada?.valor_ibs_estimado || 0), 0)
  );
  const totalIpiEstimado = round2(
    itens.reduce((acc, it) => acc + (it.tributacaoIdentificada?.valor_ipi_estimado || 0), 0)
  );
  const totalTributosReforma = round2(totalCbsEstimado + totalIbsEstimado + totalIpiEstimado);

  const itensComXmlNativo = itens.filter((it) => it.tributacaoIdentificada?.origem === 'XML').length;
  const itensComProjecao = itens.filter((it) => it.tributacaoIdentificada?.origem === 'PROJECTION').length;
  const itensNaoIdentificados = itens.filter((it) => it.tributacaoIdentificada?.origem === 'NOT_AVAILABLE').length;

  let origemGeral: BadgeOrigemFiscal = 'PROJECAO_PARAMETROS';
  let badgeLabel = '🟡 Projeção por parâmetros tributários';
  let descricaoGeral = '';

  if (itensComXmlNativo === itens.length && itens.length > 0) {
    origemGeral = 'DADOS_XML';
    badgeLabel = '🟢 Informações do XML';
    descricaoGeral = 'Alíquotas e valores apurados diretamente a partir das tags da Reforma Tributária (CBS e IBS) declaradas no XML da NF-e.';
  } else if (itensComXmlNativo > 0) {
    origemGeral = 'DADOS_XML';
    badgeLabel = '🟢 Informações do XML (Misto)';
    descricaoGeral = `${itensComXmlNativo} item(ns) com valores extraídos do XML e ${itensComProjecao} item(ns) com estimativa projetada.`;
  } else if (itensNaoIdentificados === itens.length && itens.length > 0) {
    origemGeral = 'NAO_IDENTIFICADO';
    badgeLabel = '⚪ Não identificado';
    descricaoGeral = 'Classificação tributária não determinada com segurança para os produtos desta NF-e (NCM ausente ou não reconhecido).';
  } else {
    origemGeral = 'PROJECAO_PARAMETROS';
    badgeLabel = '🟡 Projeção por parâmetros tributários';
    descricaoGeral = `XML padrão tradicional (ICMS/PIS/COFINS). Projeção estimada pelo sistema com base na EC 132/23 (versão ${CURRENT_TAX_VERSION.version}).`;
  }

  const resumoTributacao = {
    origemGeral,
    badgeLabel,
    descricao: descricaoGeral,
    versaoRegras: CURRENT_TAX_VERSION.version,
    aliquotaCbsReferencia: CURRENT_TAX_VERSION.cbsStandardReferenceRate,
    aliquotaIbsReferencia: CURRENT_TAX_VERSION.ibsStandardReferenceRate,
    totalCbsEstimado,
    totalIbsEstimado,
    totalIpiEstimado,
    totalTributosReforma,
    itensComXmlNativo,
    itensComProjecao,
    itensNaoIdentificados,
  };

  const parsedData: NfeParsedData = {
    chaveAcesso,
    numeroNF,
    serie,
    modelo,
    dataEmissao,
    dataSaidaEntrada: dataSaidaEntradaRaw,
    naturezaOperacao,
    tipoOperacao,
    finalidade,
    ambiente,
    versaoXml,
    protocolo,
    emitente: {
      cnpjCpf: emitCnpj,
      razaoSocial: emitRazao,
      nomeFantasia: emitFantasia,
      ie: emitIe,
      uf: emitUf,
      municipio: emitMun,
      endereco: emitEndereco,
      crt: emitCrt,
    },
    destinatario: {
      cnpjCpf: destCnpjCpf,
      razaoSocial: destRazao,
      ie: destIe,
      uf: destUf,
      municipio: destMun,
      endereco: destEndereco,
    },
    transporte: {
      modalidade: modFrete,
      transportadoraNome,
      transportadoraCnpj,
      placa: veicPlaca,
      uf: transportadoraUf,
      volumes: transVolumes,
      peso: transPeso,
    },
    itens,
    totais: {
      valorProdutos: round2(valorProdutos),
      valorNota: round2(valorNota),
      valorFrete: round2(valorFrete),
      valorDesconto: round2(valorDesconto),
      totalICMS: round2(totalICMS),
      totalPIS: round2(totalPIS),
      totalCOFINS: round2(totalCOFINS),
      totalIPI: round2(totalIPI),
      totalCBS: totalCbsEstimado,
      totalIBS: totalIbsEstimado,
      totalCreditosRecuperaveis: round2(totalCreditosRecuperaveis),
    },
    informacoesAdicionais: {
      infCpl,
      infAdFisco,
    },
    resumoTributacao,
    rawXml: xmlString,
  };

  return {
    success: true,
    data: parsedData,
    rawXmlLength: xmlString.length,
  };
}

/**
 * Converte um documento NF-e armazenado em NfeParsedData para consulta, reanálise e entrada
 */
export function convertNfeStoredToParsedData(doc: NfeDocumentStored): NfeParsedData {
  return {
    chaveAcesso: doc.accessKey,
    numeroNF: doc.number,
    serie: doc.series,
    modelo: doc.model,
    dataEmissao: doc.issueDate,
    dataSaidaEntrada: doc.entryDate,
    naturezaOperacao: doc.operationNature,
    tipoOperacao: doc.operationType,
    versaoXml: doc.versionXml || '4.00',
    ambiente: doc.ambiente,
    protocolo: doc.protocol,
    emitente: {
      cnpjCpf: doc.emitCnpjCpf,
      razaoSocial: doc.emitRazaoSocial,
      nomeFantasia: doc.emitNomeFantasia,
      ie: doc.emitIe,
      uf: doc.emitUf,
      municipio: doc.emitMunicipio,
      endereco: doc.emitEndereco,
      crt: doc.emitCrt,
    },
    destinatario: {
      cnpjCpf: doc.destCnpjCpf,
      razaoSocial: doc.destRazaoSocial,
      ie: doc.destIe,
      uf: doc.destUf,
      municipio: doc.destMunicipio,
      endereco: doc.destEndereco,
    },
    transporte: {
      modalidade: doc.transporteModalidade,
      transportadoraNome: doc.transportadoraNome,
      transportadoraCnpj: doc.transportadoraCnpj,
      placa: doc.transportePlaca,
      uf: doc.transporteUf,
      volumes: doc.transporteVolumes,
      peso: doc.transportePeso,
    },
    itens: doc.itens || [],
    totais: {
      valorProdutos: doc.valorProdutos || 0,
      valorNota: doc.valorTotalNfe || 0,
      valorFrete: doc.valorFrete || 0,
      valorSeguro: doc.valorSeguro || 0,
      valorDesconto: doc.valorDesconto || 0,
      valorOutros: doc.valorOutros || 0,
      totalII: doc.totalII,
      totalICMS: doc.totalICMS || 0,
      totalICMSST: doc.totalICMSST,
      totalFCP: doc.totalFCP,
      totalPIS: doc.totalPIS || 0,
      totalCOFINS: doc.totalCOFINS || 0,
      totalIPI: doc.totalIPI || 0,
      totalCBS: doc.totalCBS || 0,
      totalIBS: doc.totalIBS || 0,
      totalCreditosRecuperaveis: (doc.totalPIS || 0) + (doc.totalCOFINS || 0) + (doc.totalICMS || 0),
    },
    informacoesAdicionais: {
      infCpl: doc.informacoesComplementares,
      infAdFisco: doc.observacoes,
    },
    rawXml: doc.rawXml,
  };
}
