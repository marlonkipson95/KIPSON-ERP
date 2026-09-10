import { Router, Request, Response } from 'express';
import { getDb, isDbConfigured } from '../db/neon';

export const dbStatusRouter = Router();

/**
 * GET /api/db/status
 * Verifica o status de conexão em tempo real com o Neon PostgreSQL (Console / neondb)
 */
dbStatusRouter.get('/', async (_req: Request, res: Response): Promise<void> => {
  const configured = isDbConfigured();

  if (!configured) {
    res.status(200).json({
      success: false,
      connected: false,
      message: 'DATABASE_URL não configurada no ambiente.',
      neonConsoleProject: 'rough-glade-90760159',
      recommendedAction: 'Defina a variável DATABASE_URL com a string de conexão do Neon Console.',
    });
    return;
  }

  const sql = getDb();
  if (!sql) {
    res.status(500).json({
      success: false,
      connected: false,
      message: 'Instância do cliente Neon não pôde ser inicializada.',
    });
    return;
  }

  try {
    const startTime = Date.now();
    const result = await sql`
      SELECT 
        current_database() as "database",
        current_user as "user",
        version() as "version",
        NOW() as "serverTime"
    `;
    const latencyMs = Date.now() - startTime;

    // Verifica tabelas existentes no schema public
    const tables = await sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `;

    res.status(200).json({
      success: true,
      connected: true,
      latencyMs,
      database: result[0]?.database || 'neondb',
      user: result[0]?.user,
      serverTime: result[0]?.serverTime,
      neonProject: 'rough-glade-90760159',
      tablesFound: tables.map((t: any) => t.table_name),
      message: 'Conexão com PostgreSQL Neon estabelecida com sucesso e operacional.',
    });
  } catch (err: any) {
    console.error('[Neon DB Status Error]', err?.message || err);
    res.status(500).json({
      success: false,
      connected: false,
      error: err?.message || 'Erro ao conectar ao PostgreSQL Neon.',
      neonConsoleProject: 'rough-glade-90760159',
    });
  }
});
