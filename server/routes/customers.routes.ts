import { Router, Response } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/authMiddleware';
import { getDb } from '../db/neon';
import { Customer } from '../../src/types';

export const customersRouter = Router();

// Todas as rotas de clientes exigem autenticação obrigatória via Firebase ID Token
customersRouter.use(requireAuth);

/**
 * Cria a tabela de clientes com isolamento por usuário (user_id = Firebase UID)
 */
async function ensureCustomersTable(sql: any) {
  await sql`
    CREATE TABLE IF NOT EXISTS customers (
      user_id VARCHAR(128) NOT NULL,
      id VARCHAR(64) NOT NULL,
      nome_razao_social VARCHAR(255) NOT NULL,
      nome_fantasia VARCHAR(255),
      cpf_cnpj VARCHAR(20) NOT NULL,
      tipo_pessoa VARCHAR(2) NOT NULL DEFAULT 'PF',
      rg VARCHAR(32),
      inscricao_estadual VARCHAR(32),
      inscricao_municipal VARCHAR(32),
      is_contribuinte_icms BOOLEAN NOT NULL DEFAULT FALSE,
      is_consumidor_final BOOLEAN NOT NULL DEFAULT TRUE,
      taxpayer_status VARCHAR(32) DEFAULT 'NAO_CONTRIBUINTE',
      final_consumer BOOLEAN DEFAULT TRUE,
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
      ultima_compra TIMESTAMP WITH TIME ZONE,
      PRIMARY KEY (user_id, id)
    );
  `;
}

/**
 * GET /api/customers
 * Lista todos os clientes do usuário autenticado (WHERE user_id = req.user.uid)
 */
customersRouter.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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
    await ensureCustomersTable(sql);

    const rows = await sql`
      SELECT 
        id,
        nome_razao_social as "nomeRazaoSocial",
        nome_fantasia as "nomeFantasia",
        cpf_cnpj as "cpfCnpj",
        tipo_pessoa as "tipoPessoa",
        rg,
        inscricao_estadual as "inscricaoEstadual",
        inscricao_municipal as "inscricaoMunicipal",
        is_contribuinte_icms as "isContribuinteIcms",
        is_consumidor_final as "isConsumidorFinal",
        taxpayer_status as "customerTaxpayerStatus",
        final_consumer as "finalConsumer",
        operation_destination as "operationDestination",
        email,
        telefone,
        cep,
        logradouro,
        numero,
        complemento,
        bairro,
        municipio,
        uf,
        limite_credito as "limiteCredito",
        observacoes,
        data_cadastro as "dataCadastro",
        ativo,
        total_compras as "totalCompras",
        ultima_compra as "ultimaCompra"
      FROM customers
      WHERE user_id = ${uid}
      ORDER BY data_cadastro DESC;
    `;

    const customers: Customer[] = rows.map((r: any) => ({
      id: r.id,
      nomeRazaoSocial: r.nomeRazaoSocial,
      nomeFantasia: r.nomeFantasia || undefined,
      cpfCnpj: r.cpfCnpj,
      tipoPessoa: r.tipoPessoa || 'PF',
      rg: r.rg || undefined,
      inscricaoEstadual: r.inscricaoEstadual || undefined,
      inscricaoMunicipal: r.inscricaoMunicipal || undefined,
      isContribuinteIcms: Boolean(r.isContribuinteIcms),
      isConsumidorFinal: Boolean(r.isConsumidorFinal),
      customerTaxpayerStatus: r.customerTaxpayerStatus || 'NAO_CONTRIBUINTE',
      finalConsumer: r.finalConsumer !== null ? Boolean(r.finalConsumer) : true,
      operationDestination: r.operationDestination || 'CONSUMO_PROPRIO',
      email: r.email || '',
      telefone: r.telefone || '',
      cep: r.cep || undefined,
      logradouro: r.logradouro || undefined,
      numero: r.numero || undefined,
      complemento: r.complemento || undefined,
      bairro: r.bairro || undefined,
      municipio: r.municipio || '',
      uf: r.uf || 'SP',
      limiteCredito: r.limiteCredito ? Number(r.limiteCredito) : 0,
      observacoes: r.observacoes || undefined,
      dataCadastro: r.dataCadastro ? new Date(r.dataCadastro).toISOString() : new Date().toISOString(),
      ativo: Boolean(r.ativo),
      totalCompras: r.totalCompras ? Number(r.totalCompras) : 0,
      ultimaCompra: r.ultimaCompra ? new Date(r.ultimaCompra).toISOString() : undefined,
    }));

    res.status(200).json({
      success: true,
      data: customers,
    });
  } catch (err: any) {
    console.error('[API Customers GET]', err?.message || err);
    res.status(500).json({
      success: false,
      error: 'QUERY_FAILED',
      message: 'Erro ao consultar clientes no banco de dados.',
    });
  }
});

/**
 * POST /api/customers
 * Cria ou atualiza cliente pertencente estritamente ao Firebase UID autenticado
 */
customersRouter.post('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const uid = req.user?.uid;
  if (!uid) {
    res.status(401).json({ success: false, error: 'UNAUTHORIZED' });
    return;
  }

  const customer: Customer = req.body;
  if (!customer || !customer.id || !customer.nomeRazaoSocial || !customer.cpfCnpj) {
    res.status(400).json({
      success: false,
      error: 'INVALID_DATA',
      message: 'ID, Nome/Razão Social e CPF/CNPJ são obrigatórios.',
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
    await ensureCustomersTable(sql);

    await sql`
      INSERT INTO customers (
        user_id,
        id,
        nome_razao_social,
        nome_fantasia,
        cpf_cnpj,
        tipo_pessoa,
        rg,
        inscricao_estadual,
        inscricao_municipal,
        is_contribuinte_icms,
        is_consumidor_final,
        taxpayer_status,
        final_consumer,
        operation_destination,
        email,
        telefone,
        cep,
        logradouro,
        numero,
        complemento,
        bairro,
        municipio,
        uf,
        limite_credito,
        observacoes,
        data_cadastro,
        ativo,
        total_compras,
        ultima_compra
      ) VALUES (
        ${uid},
        ${customer.id},
        ${customer.nomeRazaoSocial},
        ${customer.nomeFantasia || null},
        ${customer.cpfCnpj},
        ${customer.tipoPessoa || 'PF'},
        ${customer.rg || null},
        ${customer.inscricaoEstadual || null},
        ${customer.inscricaoMunicipal || null},
        ${Boolean(customer.isContribuinteIcms)},
        ${Boolean(customer.isConsumidorFinal)},
        ${customer.customerTaxpayerStatus || 'NAO_CONTRIBUINTE'},
        ${Boolean(customer.finalConsumer ?? true)},
        ${customer.operationDestination || 'CONSUMO_PROPRIO'},
        ${customer.email || ''},
        ${customer.telefone || ''},
        ${customer.cep || null},
        ${customer.logradouro || null},
        ${customer.numero || null},
        ${customer.complemento || null},
        ${customer.bairro || null},
        ${customer.municipio || 'São Paulo'},
        ${customer.uf || 'SP'},
        ${customer.limiteCredito || 0},
        ${customer.observacoes || null},
        ${customer.dataCadastro ? new Date(customer.dataCadastro) : new Date()},
        ${Boolean(customer.ativo ?? true)},
        ${customer.totalCompras || 0},
        ${customer.ultimaCompra ? new Date(customer.ultimaCompra) : null}
      )
      ON CONFLICT (user_id, id) DO UPDATE SET
        nome_razao_social = EXCLUDED.nome_razao_social,
        nome_fantasia = EXCLUDED.nome_fantasia,
        cpf_cnpj = EXCLUDED.cpf_cnpj,
        tipo_pessoa = EXCLUDED.tipo_pessoa,
        rg = EXCLUDED.rg,
        inscricao_estadual = EXCLUDED.inscricao_estadual,
        inscricao_municipal = EXCLUDED.inscricao_municipal,
        is_contribuinte_icms = EXCLUDED.is_contribuinte_icms,
        is_consumidor_final = EXCLUDED.is_consumidor_final,
        taxpayer_status = EXCLUDED.taxpayer_status,
        final_consumer = EXCLUDED.final_consumer,
        operation_destination = EXCLUDED.operation_destination,
        email = EXCLUDED.email,
        telefone = EXCLUDED.telefone,
        cep = EXCLUDED.cep,
        logradouro = EXCLUDED.logradouro,
        numero = EXCLUDED.numero,
        complemento = EXCLUDED.complemento,
        bairro = EXCLUDED.bairro,
        municipio = EXCLUDED.municipio,
        uf = EXCLUDED.uf,
        limite_credito = EXCLUDED.limite_credito,
        observacoes = EXCLUDED.observacoes,
        ativo = EXCLUDED.ativo,
        total_compras = EXCLUDED.total_compras,
        ultima_compra = EXCLUDED.ultima_compra;
    `;

    res.status(200).json({
      success: true,
      message: 'Cliente salvo com sucesso no PostgreSQL Neon.',
      data: customer,
    });
  } catch (err: any) {
    console.error('[API Customers POST]', err?.message || err);
    res.status(500).json({
      success: false,
      error: 'INSERT_FAILED',
      message: 'Erro ao salvar cliente no banco de dados.',
    });
  }
});

/**
 * PUT /api/customers/:id
 * Atualiza cliente garantindo que pertence ao Firebase UID autenticado
 */
customersRouter.put('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const uid = req.user?.uid;
  const id = req.params.id;

  if (!uid) {
    res.status(401).json({ success: false, error: 'UNAUTHORIZED' });
    return;
  }

  const customer: Partial<Customer> = req.body;
  const sql = getDb();
  if (!sql) {
    res.status(503).json({ success: false, error: 'DATABASE_NOT_CONFIGURED' });
    return;
  }

  try {
    await ensureCustomersTable(sql);

    const result = await sql`
      UPDATE customers SET
        nome_razao_social = COALESCE(${customer.nomeRazaoSocial || null}, nome_razao_social),
        nome_fantasia = COALESCE(${customer.nomeFantasia || null}, nome_fantasia),
        cpf_cnpj = COALESCE(${customer.cpfCnpj || null}, cpf_cnpj),
        tipo_pessoa = COALESCE(${customer.tipoPessoa || null}, tipo_pessoa),
        rg = COALESCE(${customer.rg || null}, rg),
        inscricao_estadual = COALESCE(${customer.inscricaoEstadual || null}, inscricao_estadual),
        inscricao_municipal = COALESCE(${customer.inscricaoMunicipal || null}, inscricao_municipal),
        is_contribuinte_icms = COALESCE(${customer.isContribuinteIcms !== undefined ? customer.isContribuinteIcms : null}, is_contribuinte_icms),
        is_consumidor_final = COALESCE(${customer.isConsumidorFinal !== undefined ? customer.isConsumidorFinal : null}, is_consumidor_final),
        taxpayer_status = COALESCE(${customer.customerTaxpayerStatus || null}, taxpayer_status),
        final_consumer = COALESCE(${customer.finalConsumer !== undefined ? customer.finalConsumer : null}, final_consumer),
        operation_destination = COALESCE(${customer.operationDestination || null}, operation_destination),
        email = COALESCE(${customer.email || null}, email),
        telefone = COALESCE(${customer.telefone || null}, telefone),
        cep = COALESCE(${customer.cep || null}, cep),
        logradouro = COALESCE(${customer.logradouro || null}, logradouro),
        numero = COALESCE(${customer.numero || null}, numero),
        complemento = COALESCE(${customer.complemento || null}, complemento),
        bairro = COALESCE(${customer.bairro || null}, bairro),
        municipio = COALESCE(${customer.municipio || null}, municipio),
        uf = COALESCE(${customer.uf || null}, uf),
        limite_credito = COALESCE(${customer.limiteCredito !== undefined ? customer.limiteCredito : null}, limite_credito),
        observacoes = COALESCE(${customer.observacoes || null}, observacoes),
        ativo = COALESCE(${customer.ativo !== undefined ? customer.ativo : null}, ativo)
      WHERE user_id = ${uid} AND id = ${id}
      RETURNING id;
    `;

    if (result.length === 0) {
      res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'Cliente não encontrado ou você não possui permissão.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Cliente atualizado com sucesso.',
    });
  } catch (err: any) {
    console.error('[API Customers PUT]', err?.message || err);
    res.status(500).json({
      success: false,
      error: 'UPDATE_FAILED',
      message: 'Erro ao atualizar cliente.',
    });
  }
});

/**
 * DELETE /api/customers/:id
 * Remove cliente garantindo que pertence ao Firebase UID autenticado
 */
customersRouter.delete('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const uid = req.user?.uid;
  const id = req.params.id;

  if (!uid) {
    res.status(401).json({ success: false, error: 'UNAUTHORIZED' });
    return;
  }

  const sql = getDb();
  if (!sql) {
    res.status(503).json({ success: false, error: 'DATABASE_NOT_CONFIGURED' });
    return;
  }

  try {
    await ensureCustomersTable(sql);

    const result = await sql`
      DELETE FROM customers
      WHERE user_id = ${uid} AND id = ${id}
      RETURNING id;
    `;

    if (result.length === 0) {
      res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'Cliente não encontrado ou você não possui permissão.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Cliente '${id}' removido com sucesso.`,
    });
  } catch (err: any) {
    console.error('[API Customers DELETE]', err?.message || err);
    res.status(500).json({
      success: false,
      error: 'DELETE_FAILED',
      message: 'Erro ao excluir cliente.',
    });
  }
});
