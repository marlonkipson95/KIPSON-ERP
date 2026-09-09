import express, { Request, Response, NextFunction } from 'express';
import { apiRouter } from '../server/routes/api.routes';

const app = express();

// Middlewares essenciais
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Rotas da API REST
app.use('/api', apiRouter);

// Handler global para rotas não mapeadas no serverless
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint da API não encontrado.',
  });
});

export default app;
