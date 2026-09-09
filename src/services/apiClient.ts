/**
 * Cliente HTTP autenticado com Firebase ID Token
 * Centraliza requisições seguras para a API do backend (/api)
 */

import { auth } from '../firebaseconfig.js';

interface RequestOptions extends RequestInit {
  requiresAuth?: boolean;
}

/**
 * Obtém o Firebase ID Token atual do usuário conectado
 */
export async function getAuthToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken();
  } catch (err) {
    console.error('[API Client] Erro ao obter Firebase ID Token:', err);
    return null;
  }
}

/**
 * Executa requisição HTTP enviando Authorization: Bearer <ID_TOKEN>
 */
export async function fetchWithAuth(url: string, options: RequestOptions = {}): Promise<Response> {
  const { requiresAuth = true, headers = {}, ...rest } = options;
  const reqHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string>),
  };

  if (requiresAuth) {
    const token = await getAuthToken();
    if (token) {
      reqHeaders['Authorization'] = `Bearer ${token}`;
    }
  }

  return fetch(url, {
    ...rest,
    headers: reqHeaders,
  });
}
