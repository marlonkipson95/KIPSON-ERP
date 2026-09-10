import { Router, Response } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/authMiddleware';
import { getDb } from '../db/neon';
import { NfeDocumentStored } from '../../src/types';

export const nfeRouter = Router();

// Todas as rotas de NF-e exigem autenticação via Firebase ID Token
nfeRouter.use(requireAuth);

/**
 * Garante que a tabela nfe_documents exista no PostgreSQL Neon
 */
async function ensureNfeTable(sql: any) {
  await sql`
    CREATE TABLE IF NOT EXISTS nfe_documents (
      user_id VARCHAR(128) NOT NULL,
      access_key VARCHAR(64) NOT NULL,
      number VARCHAR(32) NOT NULL,
      series VARCHAR(16) NOT NULL,
      issue_date TIMESTAMP WITH TIME ZONE NOT NULL,
      emit_cnpj_cpf VARCHAR(20) NOT NULL,
      emit_razao_social VARCHAR(255) NOT NULL,
      dest_cnpj_cpf VARCHAR(20) NOT NULL,
      dest_razao_social VARCHAR(255) NOT NULL,
      valor_total_nfe NUMERIC(15, 2) NOT NULL DEFAULT 0,
      estoque_vinculado BOOLEAN NOT NULL DEFAULT FALSE,
      status VARCHAR(32) NOT NULL DEFAULT 'IMPORTADA',
      document_data JSONB NOT NULL,
      data_atualizacao TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, access_key)
    );
  `;
}

/**
 * GET /api/nfe
 * Lista todas as notas fiscais importadas do usuário autenticado
 */
nfeRouter.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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
      message: 'Conexão com PostgreSQL Neon não configurada.',
    });
    return;
  }

  try {
    await ensureNfeTable(sql);

    const rows = await sql`
      SELECT 
        access_key as "accessKey",
        number,
        series,
        issue_date as "issueDate",
        emit_cnpj_cpf as "emitCnpjCpf",
        emit_razao_social as "emitRazaoSocial",
        dest_cnpj_cpf as "destCnpjCpf",
        dest_razao_social as "destRazaoSocial",
        valor_total_nfe as "valorTotalNfe",
        estoque_vinculado as "estoqueVinculado",
        status,
        document_data as "documentData",
        data_atualizacao as "dataAtualizacao"
      FROM nfe_documents
      WHERE user_id = ${uid}
      ORDER BY data_atualizacao DESC
    `;

    const documents: NfeDocumentStored[] = rows.map((r: any) => {
      // Reconstitui o documento completo a partir do JSON salvo
      const data = typeof r.documentData === 'string' ? JSON.parse(r.documentData) : r.documentData;
      return {
        ...data,
        id: r.accessKey,
        accessKey: r.accessKey,
        number: r.number,
        series: r.series,
        estoqueVinculado: Boolean(r.estoqueVinculado),
        status: r.status,
        valorTotalNfe: Number(r.valorTotalNfe),
      };
    });

    res.status(200).json({
      success: true,
      data: documents,
    });
  } catch (err: any) {
    console.error('[API NFE GET]', err?.message || err);
    res.status(500).json({
      success: false,
      error: 'QUERY_FAILED',
      message: 'Erro ao consultar notas fiscais no Neon.',
    });
  }
});

/**
 * POST /api/nfe
 * Cria ou atualiza um documento NF-e no PostgreSQL Neon
 */
nfeRouter.post('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const uid = req.user?.uid;
  if (!uid) {
    res.status(401).json({ success: false, error: 'UNAUTHORIZED' });
    return;
  }

  const doc: NfeDocumentStored = req.body;
  if (!doc || !doc.accessKey || !doc.number) {
    res.status(400).json({
      success: false,
      error: 'INVALID_DATA',
      message: 'Chave de Acesso e Número da NF-e são obrigatórios.',
    });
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
    await ensureNfeTable(sql);

    const issueDateIso = doc.issueDate || new Date().toISOString();

    await sql`
      INSERT INTO nfe_documents (
        user_id,
        access_key,
        number,
        series,
        issue_date,
        emit_cnpj_cpf,
        emit_razao_social,
        dest_cnpj_cpf,
        dest_razao_social,
        valor_total_nfe,
        estoque_vinculado,
        status,
        document_data,
        data_atualizacao
      ) VALUES (
        ${uid},
        ${doc.accessKey},
        ${doc.number},
        ${doc.series || '1'},
        ${issueDateIso},
        ${doc.emitCnpjCpf || ''},
        ${doc.emitRazaoSocial || ''},
        ${doc.destCnpjCpf || ''},
        ${doc.destRazaoSocial || ''},
        ${doc.valorTotalNfe || 0},
        ${Boolean(doc.estoqueVinculado)},
        ${doc.status || 'IMPORTADA'},
        ${JSON.stringify(doc)},
        NOW()
      )
      ON CONFLICT (user_id, access_key) DO UPDATE SET
        number = EXCLUDED.number,
        series = EXCLUDED.series,
        estoque_vinculado = EXCLUDED.estoque_vinculado,
        status = EXCLUDED.status,
        document_data = EXCLUDED.document_data,
        data_atualizacao = NOW();
    `;

    res.status(200).json({
      success: true,
      message: `NF-e ${doc.number} salva com sucesso no PostgreSQL Neon.`,
      data: doc,
    });
  } catch (err: any) {
    console.error('[API NFE POST]', err?.message || err);
    res.status(500).json({
      success: false,
      error: 'INSERT_FAILED',
      message: 'Erro ao salvar documento fiscal no banco de dados.',
    });
  }
});

/**
 * DELETE /api/nfe/:accessKey
 * Remove um documento NF-e do PostgreSQL Neon
 */
nfeRouter.delete('/:accessKey', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const uid = req.user?.uid;
  const accessKey = req.params.accessKey;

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
    await ensureNfeTable(sql);

    await sql`
      DELETE FROM nfe_documents
      WHERE user_id = ${uid} AND access_key = ${accessKey}
    `;

    res.status(200).json({
      success: true,
      message: `NF-e ${accessKey} removida com sucesso do Neon.`,
    });
  } catch (err: any) {
    console.error('[API NFE DELETE]', err?.message || err);
    res.status(500).json({
      success: false,
      error: 'DELETE_FAILED',
      message: 'Erro ao excluir documento fiscal do Neon.',
    });
  }
});
