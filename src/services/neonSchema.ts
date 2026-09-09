/**
 * KIPSON ERP 1.0 — Esquema Relacional e DDL para PostgreSQL / Neon
 * 
 * Este arquivo define o esquema oficial compatível com Neon (serverless PostgreSQL).
 * Todas as entidades implementadas no ERP possuem correspondência direta:
 * 
 * - users
 * - companies
 * - customers
 * - suppliers
 * - brands
 * - product_groups
 * - product_subgroups
 * - products
 * - stock_movements
 * - quotations & quotation_items
 * - sales & sale_items
 * - fiscal_documents
 * - tax_rules & uf_rates
 * - audit_logs
 * 
 * REGRA CRÍTICA DE SEGURANÇA:
 * - O browser NUNCA se conecta diretamente com credenciais de banco.
 * - Conexão efetuada exclusivamente via DATABASE_URL no backend/serverless function.
 */

export const NEON_POSTGRES_SCHEMA_SQL = `
-- Habilita extensão para UUIDs se necessário
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USUÁRIOS DO SISTEMA
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    nome VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'OPERADOR', -- ADMIN, OPERADOR, CONSULTA
    cargo VARCHAR(128),
    departamento VARCHAR(128),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    data_cadastro TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ultimo_acesso TIMESTAMP WITH TIME ZONE
);

-- 2. EMPRESA EMISSORA
CREATE TABLE IF NOT EXISTS companies (
    id VARCHAR(64) PRIMARY KEY,
    razao_social VARCHAR(255) NOT NULL,
    nome_fantasia VARCHAR(255),
    cnpj VARCHAR(20) UNIQUE NOT NULL,
    ie VARCHAR(32),
    im VARCHAR(32),
    cnae VARCHAR(16),
    regime_tributario VARCHAR(32) NOT NULL DEFAULT 'SIMPLES_NACIONAL',
    crt VARCHAR(8) NOT NULL DEFAULT '1',
    uf VARCHAR(2) NOT NULL DEFAULT 'SP',
    municipio VARCHAR(128) NOT NULL,
    codigo_municipio_ibge VARCHAR(10),
    cep VARCHAR(10),
    logradouro VARCHAR(255),
    numero VARCHAR(32),
    bairro VARCHAR(128),
    telefone VARCHAR(32),
    email VARCHAR(255),
    data_cadastro TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. CLIENTES (CRM)
CREATE TABLE IF NOT EXISTS customers (
    id VARCHAR(64) PRIMARY KEY,
    nome_razao_social VARCHAR(255) NOT NULL,
    nome_fantasia VARCHAR(255),
    cpf_cnpj VARCHAR(20) NOT NULL,
    tipo_pessoa VARCHAR(2) NOT NULL DEFAULT 'PJ', -- PF, PJ
    rg VARCHAR(32),
    inscricao_estadual VARCHAR(32),
    inscricao_municipal VARCHAR(32),
    is_contribuinte_icms BOOLEAN NOT NULL DEFAULT FALSE,
    is_consumidor_final BOOLEAN NOT NULL DEFAULT TRUE,
    taxpayer_status VARCHAR(32) DEFAULT 'NAO_CONTRIBUINTE',
    operation_destination VARCHAR(32) DEFAULT 'CONSUMO_PROPRIO',
    email VARCHAR(255) NOT NULL,
    telefone VARCHAR(32) NOT NULL,
    cep VARCHAR(10),
    logradouro VARCHAR(255),
    numero VARCHAR(32),
    complemento VARCHAR(128),
    bairro VARCHAR(128),
    municipio VARCHAR(128) NOT NULL,
    uf VARCHAR(2) NOT NULL,
    limite_credito NUMERIC(15, 2) DEFAULT 0,
    observacoes TEXT,
    data_cadastro TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    total_compras NUMERIC(15, 2) DEFAULT 0,
    ultima_compra TIMESTAMP WITH TIME ZONE
);

-- 4. FORNECEDORES
CREATE TABLE IF NOT EXISTS suppliers (
    id VARCHAR(64) PRIMARY KEY,
    razao_social VARCHAR(255) NOT NULL,
    nome_fantasia VARCHAR(255),
    cnpj VARCHAR(20) NOT NULL,
    cpf_cnpj VARCHAR(20),
    tipo_pessoa VARCHAR(2) DEFAULT 'PJ',
    rg VARCHAR(32),
    inscricao_estadual VARCHAR(32),
    inscricao_municipal VARCHAR(32),
    email VARCHAR(255) NOT NULL,
    telefone VARCHAR(32) NOT NULL,
    cep VARCHAR(10),
    logradouro VARCHAR(255),
    numero VARCHAR(32),
    complemento VARCHAR(128),
    bairro VARCHAR(128),
    municipio VARCHAR(128) NOT NULL,
    uf VARCHAR(2) NOT NULL,
    observacoes TEXT,
    data_cadastro TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    total_nfe_importadas INT DEFAULT 0,
    valor_total_comprado NUMERIC(15, 2) DEFAULT 0,
    ultima_entrada TIMESTAMP WITH TIME ZONE,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

-- 5. MARCAS E FABRICANTES
CREATE TABLE IF NOT EXISTS brands (
    id VARCHAR(64) PRIMARY KEY,
    nome VARCHAR(128) NOT NULL,
    descricao TEXT,
    fabricante VARCHAR(128),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    data_cadastro TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. GRUPOS E SUBGRUPOS
CREATE TABLE IF NOT EXISTS product_groups (
    id VARCHAR(64) PRIMARY KEY,
    nome VARCHAR(128) NOT NULL,
    descricao TEXT,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS product_subgroups (
    id VARCHAR(64) PRIMARY KEY,
    group_id VARCHAR(64) REFERENCES product_groups(id) ON DELETE CASCADE,
    nome VARCHAR(128) NOT NULL,
    descricao TEXT,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

-- 7. PRODUTOS EM ESTOQUE
CREATE TABLE IF NOT EXISTS products (
    sku VARCHAR(64) PRIMARY KEY,
    descricao VARCHAR(255) NOT NULL,
    codigo_barras VARCHAR(64),
    unidade VARCHAR(10) DEFAULT 'UN',
    ncm VARCHAR(16) NOT NULL,
    cest VARCHAR(16),
    brand_id VARCHAR(64) REFERENCES brands(id) ON DELETE SET NULL,
    group_id VARCHAR(64) REFERENCES product_groups(id) ON DELETE SET NULL,
    subgroup_id VARCHAR(64) REFERENCES product_subgroups(id) ON DELETE SET NULL,
    fornecedor_id VARCHAR(64) REFERENCES suppliers(id) ON DELETE SET NULL,
    quantidade_estoque NUMERIC(15, 3) NOT NULL DEFAULT 0,
    estoque_minimo NUMERIC(15, 3) DEFAULT 5,
    estoque_maximo NUMERIC(15, 3),
    
    -- Custos
    preco_compra_bruto NUMERIC(15, 4) NOT NULL DEFAULT 0,
    custo_liquido_unitario NUMERIC(15, 4) NOT NULL DEFAULT 0,
    
    -- Tributos de Compra
    aliquota_icms_pct NUMERIC(6, 2) DEFAULT 0,
    aliquota_cbs_pct NUMERIC(6, 2) DEFAULT 8.8,
    aliquota_ibs_pct NUMERIC(6, 2) DEFAULT 17.7,
    aliquota_ipi_pct NUMERIC(6, 2) DEFAULT 0,
    
    -- Precificação e Venda
    modo_precificacao VARCHAR(32) DEFAULT 'MARGEM_ALVO',
    preco_venda_final NUMERIC(15, 4) NOT NULL DEFAULT 0,
    lucro_unitario_reais NUMERIC(15, 4) DEFAULT 0,
    margem_lucro_real_pct NUMERIC(6, 2) DEFAULT 0,
    
    -- Rastreabilidade NF-e
    nfe_origem_chave VARCHAR(64),
    nfe_origem_numero VARCHAR(32),
    data_ultima_nfe TIMESTAMP WITH TIME ZONE,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    data_atualizacao TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. MOVIMENTAÇÕES DE ESTOQUE (RASTREABILIDADE COMPLETA)
CREATE TABLE IF NOT EXISTS stock_movements (
    id VARCHAR(64) PRIMARY KEY,
    product_sku VARCHAR(64) REFERENCES products(sku) ON DELETE RESTRICT,
    product_description VARCHAR(255) NOT NULL,
    nfe_access_key VARCHAR(64),
    nfe_number VARCHAR(32),
    sale_id VARCHAR(64),
    sale_number INT,
    quantity NUMERIC(15, 3) NOT NULL, -- Positivo = Entrada, Negativo = Saída
    unit_cost NUMERIC(15, 4) NOT NULL,
    total_cost NUMERIC(15, 4) NOT NULL,
    movement_date TIMESTAMP WITH TIME ZONE NOT NULL,
    movement_type VARCHAR(32) NOT NULL, -- ENTRADA_NFE, SAIDA_VENDA, etc.
    source VARCHAR(32) NOT NULL,
    username VARCHAR(128),
    notes TEXT
);

-- 9. ORÇAMENTOS (NÃO BAIXAM ESTOQUE E NÃO SÃO DOCUMENTO FISCAL)
CREATE TABLE IF NOT EXISTS quotations (
    id VARCHAR(64) PRIMARY KEY,
    numero_orcamento VARCHAR(64) UNIQUE NOT NULL,
    cliente_id VARCHAR(64) REFERENCES customers(id) ON DELETE SET NULL,
    cliente_nome VARCHAR(255) NOT NULL,
    cliente_cpf_cnpj VARCHAR(20),
    data_emissao TIMESTAMP WITH TIME ZONE NOT NULL,
    validade_dias INT DEFAULT 15,
    status VARCHAR(32) NOT NULL DEFAULT 'ABERTO', -- RASCUNHO, ABERTO, ENVIADO, APROVADO, RECUSADO, EXPIRADO, CONVERTIDO_EM_VENDA, CANCELADO
    subtotal_geral NUMERIC(15, 2) NOT NULL DEFAULT 0,
    desconto_total NUMERIC(15, 2) DEFAULT 0,
    valor_total_geral NUMERIC(15, 2) NOT NULL DEFAULT 0,
    custo_total_orcamento NUMERIC(15, 2) NOT NULL DEFAULT 0,
    lucro_total_orcamento NUMERIC(15, 2) NOT NULL DEFAULT 0,
    total_cbs NUMERIC(15, 2) DEFAULT 0,
    total_ibs NUMERIC(15, 2) DEFAULT 0,
    total_ipi NUMERIC(15, 2) DEFAULT 0,
    converted_sale_id VARCHAR(64),
    converted_sale_number INT,
    converted_at TIMESTAMP WITH TIME ZONE,
    observacoes TEXT
);

CREATE TABLE IF NOT EXISTS quotation_items (
    id VARCHAR(64) PRIMARY KEY,
    quotation_id VARCHAR(64) REFERENCES quotations(id) ON DELETE CASCADE,
    product_sku VARCHAR(64) REFERENCES products(sku) ON DELETE RESTRICT,
    descricao VARCHAR(255) NOT NULL,
    ncm VARCHAR(16),
    quantidade NUMERIC(15, 3) NOT NULL,
    preco_unitario NUMERIC(15, 4) NOT NULL,
    custo_unitario NUMERIC(15, 4) NOT NULL,
    subtotal NUMERIC(15, 2) NOT NULL,
    aliquota_cbs_pct NUMERIC(6, 2) DEFAULT 8.8,
    aliquota_ibs_pct NUMERIC(6, 2) DEFAULT 17.7,
    aliquota_ipi_pct NUMERIC(6, 2) DEFAULT 0,
    total_tributos_item NUMERIC(15, 2) DEFAULT 0
);

-- 10. VENDAS REALIZADAS (OPERACIONAL EFETIVO COM BAIXA DE ESTOQUE)
CREATE TABLE IF NOT EXISTS sales (
    id VARCHAR(64) PRIMARY KEY,
    numero INT UNIQUE NOT NULL,
    data_hora TIMESTAMP WITH TIME ZONE NOT NULL,
    cliente_id VARCHAR(64) REFERENCES customers(id) ON DELETE SET NULL,
    cliente_nome VARCHAR(255) NOT NULL,
    cliente_cpf_cnpj VARCHAR(20),
    forma_pagamento VARCHAR(32) NOT NULL DEFAULT 'PIX',
    subtotal NUMERIC(15, 2) NOT NULL,
    desconto_total NUMERIC(15, 2) DEFAULT 0,
    valor_total NUMERIC(15, 2) NOT NULL,
    custo_total NUMERIC(15, 2) NOT NULL,
    lucro_total NUMERIC(15, 2) NOT NULL,
    total_cbs NUMERIC(15, 2) DEFAULT 0,
    total_ibs NUMERIC(15, 2) DEFAULT 0,
    total_ipi NUMERIC(15, 2) DEFAULT 0,
    total_tributos NUMERIC(15, 2) DEFAULT 0,
    status VARCHAR(64) NOT NULL DEFAULT 'VENDA_AGUARDANDO_DOCUMENTO_FISCAL',
    estoque_baixado BOOLEAN NOT NULL DEFAULT TRUE,
    converted_from_quotation_id VARCHAR(64),
    converted_from_quotation_number VARCHAR(64),
    observacoes TEXT
);

CREATE TABLE IF NOT EXISTS sale_items (
    id VARCHAR(64) PRIMARY KEY,
    sale_id VARCHAR(64) REFERENCES sales(id) ON DELETE CASCADE,
    product_sku VARCHAR(64) REFERENCES products(sku) ON DELETE RESTRICT,
    descricao VARCHAR(255) NOT NULL,
    ncm VARCHAR(16),
    quantidade NUMERIC(15, 3) NOT NULL,
    preco_unitario NUMERIC(15, 4) NOT NULL,
    custo_unitario NUMERIC(15, 4) NOT NULL,
    desconto_unitario NUMERIC(15, 4) DEFAULT 0,
    subtotal NUMERIC(15, 2) NOT NULL,
    aliquota_cbs NUMERIC(6, 2) DEFAULT 8.8,
    valor_cbs NUMERIC(15, 2) DEFAULT 0,
    aliquota_ibs NUMERIC(6, 2) DEFAULT 17.7,
    valor_ibs NUMERIC(15, 2) DEFAULT 0,
    aliquota_ipi NUMERIC(6, 2) DEFAULT 0,
    valor_ipi NUMERIC(15, 2) DEFAULT 0,
    total_tributos NUMERIC(15, 2) DEFAULT 0,
    lucro_item NUMERIC(15, 2) DEFAULT 0
);

-- 11. DOCUMENTOS FISCAIS INTERNOS (NFC-e / NF-e)
CREATE TABLE IF NOT EXISTS fiscal_documents (
    id VARCHAR(64) PRIMARY KEY,
    numero VARCHAR(32) NOT NULL,
    serie VARCHAR(8) NOT NULL DEFAULT '1',
    tipo VARCHAR(16) NOT NULL DEFAULT 'NFCe',
    data_hora_emissao TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(64) NOT NULL DEFAULT 'AGUARDANDO_INTEGRACAO',
    venda_id VARCHAR(64) REFERENCES sales(id) ON DELETE CASCADE,
    valor_total NUMERIC(15, 2) NOT NULL,
    chave_acesso VARCHAR(64),
    protocolo_autorizacao VARCHAR(64),
    danfe_impresso BOOLEAN DEFAULT FALSE
);

-- 12. LOGS DE AUDITORIA FISCAL
CREATE TABLE IF NOT EXISTS tax_audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    data_hora TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    usuario VARCHAR(128) NOT NULL,
    regra_id VARCHAR(64),
    regra_nome VARCHAR(255),
    acao VARCHAR(64) NOT NULL,
    motivo TEXT,
    fonte VARCHAR(32) DEFAULT 'USUARIO',
    vigencia VARCHAR(32)
);
`;

/**
 * Interface do conector de dados Neon / PostgreSQL
 * Permite alternar transparente entre LocalStorageFiscalAdapter e NeonFiscalAdapter
 */
export interface NeonDatabaseConfig {
  databaseUrl?: string;
  isServerless: boolean;
  ssl: boolean;
}
