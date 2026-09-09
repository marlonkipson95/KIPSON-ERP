import { NcmInfo } from '../types';

export const NCM_DATABASE: NcmInfo[] = [
  // --- INFORMÁTICA E ELETRÔNICOS ---
  {
    codigo: '8471.30.12',
    descricao: 'Notebooks e computadores portáteis com peso inferior a 3,5 kg',
    categoria: 'Informática e Eletrônicos',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 0.0,
    regime: 'PADRAO',
    observacao: 'Regime Geral do IVA Dual (CBS 8,8% + IBS 17,7% = 26,5%)'
  },
  {
    codigo: '8471.49.00',
    descricao: 'Servidores de rede e computadores corporativos em rack',
    categoria: 'Informática e Eletrônicos',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 0.0,
    regime: 'PADRAO',
    observacao: 'Regime Geral padrão (26,5%)'
  },
  {
    codigo: '8471.60.52',
    descricao: 'Teclados para máquinas automáticas de processamento de dados',
    categoria: 'Informática e Eletrônicos',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 0.0,
    regime: 'PADRAO',
    observacao: 'Periféricos e Acessórios'
  },
  {
    codigo: '8471.70.10',
    descricao: 'Unidades de disco rígido (HDD) e drives de estado sólido (SSD)',
    categoria: 'Informática e Eletrônicos',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 0.0,
    regime: 'PADRAO',
    observacao: 'Dispositivos de armazenamento digital'
  },
  {
    codigo: '8528.52.00',
    descricao: 'Monitores de vídeo LED/LCD com conexão direta a computador',
    categoria: 'Informática e Eletrônicos',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 2.0,
    regime: 'PADRAO',
    observacao: 'Regime Geral + IPI residual'
  },

  // --- TELECOMUNICAÇÕES ---
  {
    codigo: '8517.13.00',
    descricao: 'Smartphones e aparelhos telefônicos celulares 4G/5G',
    categoria: 'Telecomunicações',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 0.0,
    regime: 'PADRAO',
    observacao: 'Regime Geral (Total de 26,5%)'
  },
  {
    codigo: '8517.62.77',
    descricao: 'Roteadores digitais Wi-Fi 6 e equipamentos de comutação IP',
    categoria: 'Telecomunicações',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 0.0,
    regime: 'PADRAO',
    observacao: 'Equipamentos de infraestrutura e redes'
  },

  // --- CESTA BÁSICA NACIONAL (ALÍQUOTA ZERO - ISENÇÃO 100%) ---
  {
    codigo: '1006.30.21',
    descricao: 'Arroz semibranqueado ou branqueado, polido ou glaciado',
    categoria: 'Cesta Básica Nacional',
    aliquota_cbs_padrao: 0.0,
    aliquota_ibs_padrao: 0.0,
    aliquota_ipi_padrao: 0.0,
    regime: 'ISENTO_CESTA',
    observacao: 'Isenção total / Alíquota Zero de CBS e IBS (Cesta Básica Nacional EC 132/23)'
  },
  {
    codigo: '0713.33.99',
    descricao: 'Feijão preto, feijão carioca e outros feijões comuns secos',
    categoria: 'Cesta Básica Nacional',
    aliquota_cbs_padrao: 0.0,
    aliquota_ibs_padrao: 0.0,
    aliquota_ipi_padrao: 0.0,
    regime: 'ISENTO_CESTA',
    observacao: 'Alíquota Zero de CBS e IBS (Item essencial da Cesta Básica)'
  },
  {
    codigo: '0401.20.10',
    descricao: 'Leite UHT (longa vida) integral em embalagem Tetra Pak',
    categoria: 'Cesta Básica Nacional',
    aliquota_cbs_padrao: 0.0,
    aliquota_ibs_padrao: 0.0,
    aliquota_ipi_padrao: 0.0,
    regime: 'ISENTO_CESTA',
    observacao: 'Alíquota Zero de CBS e IBS'
  },
  {
    codigo: '0901.21.00',
    descricao: 'Café torrado e moído não descafeinado',
    categoria: 'Cesta Básica Nacional',
    aliquota_cbs_padrao: 0.0,
    aliquota_ibs_padrao: 0.0,
    aliquota_ipi_padrao: 0.0,
    regime: 'ISENTO_CESTA',
    observacao: 'Alíquota Zero de CBS e IBS (Cesta Básica)'
  },
  {
    codigo: '1507.90.11',
    descricao: 'Óleo de soja refinado para consumo humano',
    categoria: 'Cesta Básica Nacional',
    aliquota_cbs_padrao: 0.0,
    aliquota_ibs_padrao: 0.0,
    aliquota_ipi_padrao: 0.0,
    regime: 'ISENTO_CESTA',
    observacao: 'Alíquota Zero de CBS e IBS'
  },
  {
    codigo: '1101.00.10',
    descricao: 'Farinha de trigo de primeira qualidade enriquecida com ferro',
    categoria: 'Cesta Básica Nacional',
    aliquota_cbs_padrao: 0.0,
    aliquota_ibs_padrao: 0.0,
    aliquota_ipi_padrao: 0.0,
    regime: 'ISENTO_CESTA',
    observacao: 'Alíquota Zero de CBS e IBS'
  },

  // --- ALIMENTOS INDUSTRIALIZADOS (REDUÇÃO 60% OU PADRÃO) ---
  {
    codigo: '1905.90.90',
    descricao: 'Pães especiais, torradas, biscoitos e bolachas alimentícias',
    categoria: 'Alimentos Industrializados',
    aliquota_cbs_padrao: 3.52,
    aliquota_ibs_padrao: 7.08,
    aliquota_ipi_padrao: 0.0,
    regime: 'REDUZIDO_60',
    observacao: 'Redução de 60% da alíquota padrão para alimentos (CBS 3,52% + IBS 7,08% = 10,6%)'
  },
  {
    codigo: '1902.19.00',
    descricao: 'Massas alimentícias secas (macarrão e espaguete) sem ovos',
    categoria: 'Alimentos Industrializados',
    aliquota_cbs_padrao: 3.52,
    aliquota_ibs_padrao: 7.08,
    aliquota_ipi_padrao: 0.0,
    regime: 'REDUZIDO_60',
    observacao: 'Redução de 60% da alíquota padrão'
  },
  {
    codigo: '0201.30.00',
    descricao: 'Carnes desossadas de bovino, frescas ou refrigeradas',
    categoria: 'Alimentos Industrializados',
    aliquota_cbs_padrao: 0.0,
    aliquota_ibs_padrao: 0.0,
    aliquota_ipi_padrao: 0.0,
    regime: 'ISENTO_CESTA',
    observacao: 'Proteínas da Cesta Básica Nacional com alíquota zero'
  },
  {
    codigo: '1806.32.10',
    descricao: 'Chocolates em barras e tabletes recheados',
    categoria: 'Alimentos Industrializados',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 5.0,
    regime: 'PADRAO',
    observacao: 'Regime Geral + IPI sobre confeitaria'
  },

  // --- SAÚDE E FARMACÊUTICA (REDUÇÃO DE 60%) ---
  {
    codigo: '3004.90.99',
    descricao: 'Medicamentos para uso humano (analgésicos, anti-inflamatórios e antibióticos)',
    categoria: 'Saúde e Farmacêutica',
    aliquota_cbs_padrao: 3.52,
    aliquota_ibs_padrao: 7.08,
    aliquota_ipi_padrao: 0.0,
    regime: 'REDUZIDO_60',
    observacao: 'Redução de 60% da alíquota padrão para fármacos essenciais (CBS 3,52% + IBS 7,08% = 10,6%)'
  },
  {
    codigo: '3004.20.99',
    descricao: 'Antibióticos de amplo espectro para tratamento de infecções',
    categoria: 'Saúde e Farmacêutica',
    aliquota_cbs_padrao: 3.52,
    aliquota_ibs_padrao: 7.08,
    aliquota_ipi_padrao: 0.0,
    regime: 'REDUZIDO_60',
    observacao: 'Redução de 60% da alíquota padrão'
  },
  {
    codigo: '9018.90.99',
    descricao: 'Instrumentos e aparelhos para medicina, cirurgia ou diagnóstico clínico',
    categoria: 'Saúde e Farmacêutica',
    aliquota_cbs_padrao: 3.52,
    aliquota_ibs_padrao: 7.08,
    aliquota_ipi_padrao: 0.0,
    regime: 'REDUZIDO_60',
    observacao: 'Dispositivos médicos essenciais com redução de 60%'
  },

  // --- BEBIDAS E IMPOSTO SELETIVO (EXTRAFISCALIDADE) ---
  {
    codigo: '2203.00.00',
    descricao: 'Cervejas de malte e chopes artesanais',
    categoria: 'Bebidas e Seletivo',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 10.0,
    regime: 'SELETIVO',
    observacao: 'Regime Geral + Imposto Seletivo ("Imposto do Pecado" / IPI) de 10%'
  },
  {
    codigo: '2208.40.00',
    descricao: 'Cachaças, aguardentes de cana e licores destilados',
    categoria: 'Bebidas e Seletivo',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 15.0,
    regime: 'SELETIVO',
    observacao: 'Regime Geral + Imposto Seletivo de 15% sobre destilados'
  },
  {
    codigo: '2202.10.00',
    descricao: 'Refrigerantes e águas gaseificadas aromatizadas ou adicionadas de açúcar',
    categoria: 'Bebidas e Seletivo',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 4.0,
    regime: 'SELETIVO',
    observacao: 'Regime Geral + Imposto Seletivo sobre bebidas açucaradas'
  },

  // --- AUTOMOTIVO E TRANSPORTE ---
  {
    codigo: '8703.23.10',
    descricao: 'Veículos automóveis de passageiros (cilindrada > 1500 e <= 3000 cm³)',
    categoria: 'Automotivo',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 11.0,
    regime: 'SELETIVO',
    observacao: 'Regime Geral + IPI/Imposto Seletivo sobre veículos'
  },
  {
    codigo: '8708.29.99',
    descricao: 'Partes e acessórios de carroçarias para veículos automóveis',
    categoria: 'Automotivo',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 5.0,
    regime: 'PADRAO',
    observacao: 'Regime Geral + IPI padrão em autopeças'
  },
  {
    codigo: '4011.10.00',
    descricao: 'Pneus novos de borracha dos tipos utilizados em automóveis de passageiros',
    categoria: 'Automotivo',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 5.0,
    regime: 'PADRAO',
    observacao: 'Regime Geral de pneumáticos'
  },

  // --- MOBILIÁRIO E DECORAÇÃO ---
  {
    codigo: '9403.60.00',
    descricao: 'Móveis de madeira para escritórios, salas e dormitórios',
    categoria: 'Mobiliário e Decoração',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 3.0,
    regime: 'PADRAO',
    observacao: 'Regime Geral + IPI moderado (3%)'
  },
  {
    codigo: '9401.30.90',
    descricao: 'Assentos giratórios de altura ajustável (cadeiras de escritório ergonômicas)',
    categoria: 'Mobiliário e Decoração',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 2.0,
    regime: 'PADRAO',
    observacao: 'Regime Geral do IVA Dual'
  },

  // --- CONSTRUÇÃO CIVIL ---
  {
    codigo: '2523.29.10',
    descricao: 'Cimento Portland comum e materiais para construção civil',
    categoria: 'Construção Civil',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 4.0,
    regime: 'PADRAO',
    observacao: 'Regime Geral de Bens Duráveis / Materiais'
  },
  {
    codigo: '7214.20.00',
    descricao: 'Barras de ferro ou aço laminadas (vergalhões para concreto armado)',
    categoria: 'Construção Civil',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 3.0,
    regime: 'PADRAO',
    observacao: 'Materiais estruturais de construção'
  },
  {
    codigo: '6907.21.00',
    descricao: 'Placas e ladrilhos de cerâmica para pavimentação ou revestimento (porcelanato)',
    categoria: 'Construção Civil',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 3.5,
    regime: 'PADRAO',
    observacao: 'Acabamentos cerâmicos'
  },

  // --- TÊXTIL E VESTUÁRIO ---
  {
    codigo: '6109.10.00',
    descricao: 'Camisetas (T-shirts) e vestuário de malha de algodão',
    categoria: 'Têxtil e Vestuário',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 0.0,
    regime: 'PADRAO',
    observacao: 'Regime Geral padrão do IVA Dual'
  },
  {
    codigo: '6203.42.00',
    descricao: 'Calças e bermudas de algodão (jeans masculinos e unissex)',
    categoria: 'Têxtil e Vestuário',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 0.0,
    regime: 'PADRAO',
    observacao: 'Vestuário confeccionado'
  },
  {
    codigo: '6403.99.90',
    descricao: 'Calçados com sola exterior de borracha e parte superior de couro natural',
    categoria: 'Têxtil e Vestuário',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 3.0,
    regime: 'PADRAO',
    observacao: 'Calçados e artefatos de couro'
  },

  // --- HIGIENE PESSOAL E COSMÉTICOS ---
  {
    codigo: '3401.11.90',
    descricao: 'Sabonetes de toucador e preparações orgânicas tensoativas em barras',
    categoria: 'Higiene e Beleza',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 2.0,
    regime: 'PADRAO',
    observacao: 'Higiene corporal básica'
  },
  {
    codigo: '3306.10.00',
    descricao: 'Dentifrícios (cremes dentais e pastas profiláticas)',
    categoria: 'Higiene e Beleza',
    aliquota_cbs_padrao: 3.52,
    aliquota_ibs_padrao: 7.08,
    aliquota_ipi_padrao: 0.0,
    regime: 'REDUZIDO_60',
    observacao: 'Produto de higiene básica e saúde bucal com redução de 60%'
  },
  {
    codigo: '3303.00.10',
    descricao: 'Perfumes e águas-de-colônia de luxo',
    categoria: 'Higiene e Beleza',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 12.0,
    regime: 'PADRAO',
    observacao: 'Cosméticos de luxo com IPI elevado'
  },

  // --- FERRAMENTAS E MÁQUINAS ---
  {
    codigo: '8467.21.00',
    descricao: 'Furadeiras elétricas portáteis de todos os tipos (incluindo marteletes)',
    categoria: 'Ferramentas e Máquinas',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 5.0,
    regime: 'PADRAO',
    observacao: 'Ferramentas eletromecânicas com motor incorporado'
  },
  {
    codigo: '8204.11.00',
    descricao: 'Chaves de fenda, chaves de boca e ferramentas manuais de aperto',
    categoria: 'Ferramentas e Máquinas',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 4.0,
    regime: 'PADRAO',
    observacao: 'Ferramentas manuais profissionais'
  },

  // --- ELETRODOMÉSTICOS E LINHA BRANCA ---
  {
    codigo: '8418.10.00',
    descricao: 'Refrigeradores e congeladores (geladeiras Frost Free duplex)',
    categoria: 'Eletrodomésticos',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 7.0,
    regime: 'PADRAO',
    observacao: 'Eletrodomésticos da Linha Branca'
  },
  {
    codigo: '8450.11.00',
    descricao: 'Máquinas de lavar roupa automáticas de uso doméstico',
    categoria: 'Eletrodomésticos',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 6.0,
    regime: 'PADRAO',
    observacao: 'Lavadoras automáticas'
  },
  {
    codigo: '8516.50.00',
    descricao: 'Fornos micro-ondas de uso doméstico',
    categoria: 'Eletrodomésticos',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 5.0,
    regime: 'PADRAO',
    observacao: 'Aparelhos eletrotérmicos para cozinha'
  },

  // --- PAPELARIA E EMBALAGENS ---
  {
    codigo: '4820.20.00',
    descricao: 'Cadernos, blocos e livros de notas escolares e de escritório',
    categoria: 'Papelaria e Embalagens',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 0.0,
    regime: 'PADRAO',
    observacao: 'Artigos de papelaria e material didático'
  },
  {
    codigo: '4819.10.00',
    descricao: 'Caixas de papel ou cartão ondulado para expedição e logística',
    categoria: 'Papelaria e Embalagens',
    aliquota_cbs_padrao: 8.8,
    aliquota_ibs_padrao: 17.7,
    aliquota_ipi_padrao: 2.0,
    regime: 'PADRAO',
    observacao: 'Embalagens e caixas'
  }
];

/**
 * Remove qualquer caractere que não seja dígito
 * Ex: "8471.30.12" -> "84713012"
 */
export function normalizeNcm(ncmCode: string): string {
  if (!ncmCode) return '';
  return ncmCode.replace(/\D/g, '');
}

/**
 * Formata um código numérico de 8 dígitos para o padrão NCM "XXXX.XX.XX"
 * Ex: "84713012" -> "8471.30.12"
 */
export function formatNcm(ncmDigits: string): string {
  const clean = normalizeNcm(ncmDigits);
  if (clean.length === 8) {
    return `${clean.slice(0, 4)}.${clean.slice(4, 6)}.${clean.slice(6, 8)}`;
  }
  return ncmDigits;
}

/**
 * Busca flexível de NCM permitindo com ponto, sem ponto ou busca parcial
 */
export function findNcm(ncmInput: string): NcmInfo | undefined {
  if (!ncmInput) return undefined;
  const cleanInput = normalizeNcm(ncmInput);
  return NCM_DATABASE.find(item => {
    const cleanItem = normalizeNcm(item.codigo);
    return cleanItem === cleanInput || item.codigo === ncmInput;
  });
}

/**
 * Retorna todas as categorias únicas de NCM
 */
export function getAllNcmCategories(): string[] {
  const set = new Set<string>();
  NCM_DATABASE.forEach(n => set.add(n.categoria));
  return Array.from(set).sort();
}

/**
 * Filtro avançado de NCM aceitando texto (com ou sem ponto) e categoria
 */
export function searchNcms(term: string, categoria?: string): NcmInfo[] {
  const cleanTerm = normalizeNcm(term);
  const lowerTerm = term.toLowerCase().trim();

  return NCM_DATABASE.filter(item => {
    // Filtro de categoria
    if (categoria && categoria !== 'TODAS' && item.categoria !== categoria) {
      return false;
    }

    if (!term) return true;

    const cleanCode = normalizeNcm(item.codigo);

    // Se o usuário digitou números sem ponto, verificar se coincide com o código limpo
    if (cleanTerm.length > 0 && cleanCode.includes(cleanTerm)) {
      return true;
    }

    // Busca por código formatado, descrição ou categoria
    return (
      item.codigo.toLowerCase().includes(lowerTerm) ||
      item.descricao.toLowerCase().includes(lowerTerm) ||
      item.categoria.toLowerCase().includes(lowerTerm) ||
      (item.observacao && item.observacao.toLowerCase().includes(lowerTerm))
    );
  });
}
