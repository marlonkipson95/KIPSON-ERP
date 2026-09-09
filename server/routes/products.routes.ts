import { Router, Response } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/authMiddleware';
import { getDb, isDbConfigured } from '../db/neon';
import { ProdutoOutput } from '../../src/types';

export const productsRouter = Router();

// Todas as rotas de produtos exigem autenticação obrigatória via Firebase ID Token
productsRouter.use(requireAuth);

/**
 * GET /api/products
 * Lista os produtos pertencentes estritamente ao usuário autenticado (user_id = req.user.uid)
 */
productsRouter.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const uid = req.user?.uid;
  if (!uid) {
    res.status(401).json({ success: false, error: 'UNAUTHORIZED' });
    return;
  }

  const sql = getDb();
  if (!sql) {
    res.status(503).json({
      success: false,
      error: 'DATABASE_NOT_CONFIGURED',
      message: 'Conexão com PostgreSQL Neon não configurada (DATABASE_URL ausente).',
    });
    return;
  }

  try {
    // Garante que a tabela exista com a coluna user_id
    await sql`
      CREATE TABLE IF NOT EXISTS products (
        user_id VARCHAR(128) NOT NULL,
        sku VARCHAR(64) NOT NULL,
        descricao VARCHAR(255) NOT NULL,
        ncm VARCHAR(16) NOT NULL,
        codigo_barras VARCHAR(64),
        unidade VARCHAR(10) DEFAULT 'UN',
        brand_id VARCHAR(64),
        brand_name VARCHAR(128),
        group_id VARCHAR(64),
        group_name VARCHAR(128),
        subgroup_id VARCHAR(64),
        subgroup_name VARCHAR(128),
        quantidade_estoque NUMERIC(15, 3) NOT NULL DEFAULT 0,
        estoque_minimo NUMERIC(15, 3) DEFAULT 5,
        custos JSONB NOT NULL,
        tributos_unitarios JSONB NOT NULL,
        precificacao JSONB NOT NULL,
        visao_estoque_consolidada JSONB NOT NULL,
        data_atualizacao TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, sku)
      );
    `;

    // Consulta filtrada estritamente pelo Firebase UID autenticado
    const rows = await sql`
      SELECT 
        sku,
        descricao,
        ncm,
        codigo_barras as "codigoBarras",
        unidade,
        brand_id as "brandId",
        brand_name as "brandName",
        group_id as "groupId",
        group_name as "groupName",
        subgroup_id as "subgroupId",
        subgroup_name as "subgroupName",
        quantidade_estoque as "quantidade_estoque",
        estoque_minimo as "estoqueMinimo",
        custos,
        tributos_unitarios,
        precificacao,
        visao_estoque_consolidada
      FROM products
      WHERE user_id = ${uid}
      ORDER BY data_atualizacao DESC
    `;

    const products: ProdutoOutput[] = rows.map((r: any) => ({
      sku: r.sku,
      descricao: r.descricao,
      ncm: r.ncm,
      codigoBarras: r.codigoBarras || undefined,
      unidade: r.unidade || 'UN',
      brandId: r.brandId || undefined,
      brandName: r.brandName || undefined,
      groupId: r.groupId || undefined,
      groupName: r.groupName || undefined,
      subgroupId: r.subgroupId || undefined,
      subgroupName: r.subgroupName || undefined,
      quantidade_estoque: Number(r.quantidade_estoque),
      estoqueMinimo: r.estoqueMinimo !== null ? Number(r.estoqueMinimo) : 5,
      custos: r.custos,
      tributos_unitarios: r.tributos_unitarios,
      precificacao: r.precificacao,
      visao_estoque_consolidada: r.visao_estoque_consolidada,
    }));

    res.status(200).json({
      success: true,
      data: products,
    });
  } catch (err: any) {
    console.error('[API Products GET]', err?.message || err);
    res.status(500).json({
      success: false,
      error: 'QUERY_FAILED',
      message: 'Erro ao consultar produtos no banco de dados.',
    });
  }
});

/**
 * POST /api/products
 * Cria ou atualiza um produto no Neon associado ao Firebase UID autenticado
 */
productsRouter.post('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const uid = req.user?.uid;
  if (!uid) {
    res.status(401).json({ success: false, error: 'UNAUTHORIZED' });
    return;
  }

  const product: ProdutoOutput = req.body;
  if (!product || !product.sku || !product.descricao) {
    res.status(400).json({
      success: false,
      error: 'INVALID_DATA',
      message: 'SKU e Descrição são obrigatórios.',
    });
    return;
  }

  const sql = getDb();
  if (!sql) {
    res.status(503).json({
      success: false,
      error: 'DATABASE_NOT_CONFIGURED',
      message: 'Conexão com PostgreSQL Neon não configurada.',
    });
    return;
  }

  try {
    await sql`
      INSERT INTO products (
        user_id,
        sku,
        descricao,
        ncm,
        codigo_barras,
        unidade,
        brand_id,
        brand_name,
        group_id,
        group_name,
        subgroup_id,
        subgroup_name,
        quantidade_estoque,
        estoque_minimo,
        custos,
        tributos_unitarios,
        precificacao,
        visao_estoque_consolidada,
        data_atualizacao
      ) VALUES (
        ${uid},
        ${product.sku},
        ${product.descricao},
        ${product.ncm || '0000.00.00'},
        ${product.codigoBarras || null},
        ${product.unidade || 'UN'},
        ${product.brandId || null},
        ${product.brandName || null},
        ${product.groupId || null},
        ${product.groupName || null},
        ${product.subgroupId || null},
        ${product.subgroupName || null},
        ${product.quantidade_estoque || 0},
        ${product.estoqueMinimo || 5},
        ${JSON.stringify(product.custos)},
        ${JSON.stringify(product.tributos_unitarios)},
        ${JSON.stringify(product.precificacao)},
        ${JSON.stringify(product.visao_estoque_consolidada)},
        NOW()
      )
      ON CONFLICT (user_id, sku) DO UPDATE SET
        descricao = EXCLUDED.descricao,
        ncm = EXCLUDED.ncm,
        codigo_barras = EXCLUDED.codigo_barras,
        unidade = EXCLUDED.unidade,
        brand_id = EXCLUDED.brand_id,
        brand_name = EXCLUDED.brand_name,
        group_id = EXCLUDED.group_id,
        group_name = EXCLUDED.group_name,
        subgroup_id = EXCLUDED.subgroup_id,
        subgroup_name = EXCLUDED.subgroup_name,
        quantidade_estoque = EXCLUDED.quantidade_estoque,
        estoque_minimo = EXCLUDED.estoque_minimo,
        custos = EXCLUDED.custos,
        tributos_unitarios = EXCLUDED.tributos_unitarios,
        precificacao = EXCLUDED.precificacao,
        visao_estoque_consolidada = EXCLUDED.visao_estoque_consolidada,
        data_atualizacao = NOW();
    `;

    res.status(200).json({
      success: true,
      message: 'Produto salvo com sucesso no PostgreSQL Neon.',
      data: product,
    });
  } catch (err: any) {
    console.error('[API Products POST]', err?.message || err);
    res.status(500).json({
      success: false,
      error: 'INSERT_FAILED',
      message: 'Erro ao salvar produto no banco de dados.',
    });
  }
});

/**
 * DELETE /api/products/:sku
 * Remove um produto assegurando que pertence ao usuário autenticado
 */
productsRouter.delete('/:sku', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const uid = req.user?.uid;
  const sku = req.params.sku;

  if (!uid) {
    res.status(401).json({ success: false, error: 'UNAUTHORIZED' });
    return;
  }

  const sql = getDb();
  if (!sql) {
    res.status(503).json({
      success: false,
      error: 'DATABASE_NOT_CONFIGURED',
    });
    return;
  }

  try {
    const result = await sql`
      DELETE FROM products
      WHERE user_id = ${uid} AND sku = ${sku}
    `;

    res.status(200).json({
      success: true,
      message: `Produto '${sku}' removido com sucesso.`,
    });
  } catch (err: any) {
    console.error('[API Products DELETE]', err?.message || err);
    res.status(500).json({
      success: false,
      error: 'DELETE_FAILED',
      message: 'Erro ao remover produto.',
    });
  }
});
