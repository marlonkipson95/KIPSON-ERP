import { Router, Request, Response, NextFunction } from 'express';

import { productsRouter } from './products.routes';
import { customersRouter } from './customers.routes';
import { nfeRouter } from './nfe.routes';
import { dbStatusRouter } from './dbStatus.routes';

export const apiRouter = Router();

// Endpoint de verificação de integridade da API
apiRouter.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'ERP Backend API online e operacional',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Endpoint de diagnóstico e monitoramento do PostgreSQL Neon
apiRouter.use('/db', dbStatusRouter);

// Rotas de Produtos, Clientes e NF-e isoladas por Firebase UID
apiRouter.use('/products', productsRouter);
apiRouter.use('/customers', customersRouter);
apiRouter.use('/nfe', nfeRouter);

// Middleware para capturar rotas /api não encontradas
apiRouter.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint da API não encontrado.',
  });
});

// Middleware de tratamento global de erros para /api
apiRouter.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[API Error]', err?.message || err);
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Erro interno no servidor.',
  });
});
