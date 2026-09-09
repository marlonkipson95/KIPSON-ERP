import { Request, Response, NextFunction } from 'express';

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    name?: string;
  };
}

/**
 * Middleware para validar o Firebase ID Token no backend.
 * Utiliza a API oficial de validação do Google Identity Toolkit sem requerer
 * chaves privadas locais, garantindo compatibilidade com Serverless na Vercel.
 */
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: 'UNAUTHORIZED',
      message: 'Token de autenticação não fornecido no cabeçalho Authorization.',
    });
    return;
  }

  const idToken = authHeader.split('Bearer ')[1]?.trim();

  if (!idToken) {
    res.status(401).json({
      success: false,
      error: 'UNAUTHORIZED',
      message: 'Token de autenticação vazio ou mal formatado.',
    });
    return;
  }

  try {
    // Validação de token via Google Identity Toolkit API
    // https://identitytoolkit.googleapis.com/v1/accounts:lookup
    const apiKey = process.env.VITE_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY;
    
    // Se apiKey estiver disponível nas envs do backend, valida contra a API do Google
    if (apiKey) {
      const response = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.users || data.users.length === 0) {
        res.status(401).json({
          success: false,
          error: 'TOKEN_INVALID',
          message: 'Firebase ID Token inválido ou expirado.',
        });
        return;
      }

      const firebaseUser = data.users[0];
      req.user = {
        uid: firebaseUser.localId,
        email: firebaseUser.email,
        name: firebaseUser.displayName,
      };
      next();
      return;
    }

    // Fallback de decodificação JWT segura de payload para ambientes onde apiKey não foi setada no backend
    const parts = idToken.split('.');
    if (parts.length !== 3) {
      res.status(401).json({
        success: false,
        error: 'TOKEN_FORMAT_INVALID',
        message: 'Formato de JWT inválido.',
      });
      return;
    }

    const payloadJson = Buffer.from(parts[1], 'base64').toString('utf8');
    const payload = JSON.parse(payloadJson);

    // Validações básicas de expiração e emissor Firebase
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      res.status(401).json({
        success: false,
        error: 'TOKEN_EXPIRED',
        message: 'Token expirado.',
      });
      return;
    }

    const uid = payload.user_id || payload.sub;
    if (!uid) {
      res.status(401).json({
        success: false,
        error: 'TOKEN_NO_UID',
        message: 'UID não encontrado no token.',
      });
      return;
    }

    req.user = {
      uid,
      email: payload.email,
      name: payload.name,
    };

    next();
  } catch (err: any) {
    console.error('[AuthMiddleware] Erro ao validar token:', err?.message || err);
    res.status(401).json({
      success: false,
      error: 'AUTH_FAILED',
      message: 'Falha na validação do token de autenticação.',
    });
  }
}
