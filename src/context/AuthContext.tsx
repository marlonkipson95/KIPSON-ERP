import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendEmailVerification,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, firebaseConfig } from '../firebaseconfig.js';

export interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  isEmailVerified: boolean;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (email: string, pass: string, name?: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  reloadUser: () => Promise<boolean>;
  logout: () => Promise<void>;
  isApiKeyConfigured: boolean;
  saveCustomApiKey: (key: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isEmailVerified, setIsEmailVerified] = useState<boolean>(false);

  // Verifica se a API Key já foi configurada
  const isApiKeyConfigured = Boolean(
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.includes('SUBSTITUA_PELA_SUA_API_KEY') &&
    firebaseConfig.apiKey !== 'AIzaSyB_SUBSTITUA_PELA_SUA_API_KEY_DO_FIREBASE'
  );

  useEffect(() => {
    // Carrega dados preliminares salvos no localStorage para agilizar o carregamento
    try {
      const savedUser = localStorage.getItem('erp_auth_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        setIsEmailVerified(Boolean(parsed.emailVerified));
      }
    } catch (e) {
      console.warn('Erro ao carregar dados salvos no localStorage:', e);
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user) {
        setIsEmailVerified(user.emailVerified);
        // Persiste dados da sessão no localStorage conforme solicitado
        const userData = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          emailVerified: user.emailVerified,
          photoURL: user.photoURL,
          providerId: user.providerData?.[0]?.providerId || 'password',
          lastLoginAt: new Date().toISOString(),
        };
        localStorage.setItem('erp_auth_user', JSON.stringify(userData));
      } else {
        setIsEmailVerified(false);
        localStorage.removeItem('erp_auth_user');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithEmail = async (email: string, pass: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), pass);
    setCurrentUser(cred.user);
    setIsEmailVerified(cred.user.emailVerified);

    // Se o e-mail não estiver verificado, envia aviso
    if (!cred.user.emailVerified) {
      try {
        await sendEmailVerification(cred.user);
      } catch (err: any) {
        console.warn('Tentativa de envio de e-mail de verificação no login:', err?.message);
      }
    }
  };

  const registerWithEmail = async (email: string, pass: string, name?: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
    if (name && cred.user) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    // Envio obrigatório do e-mail padrão do Firebase para validação
    await sendEmailVerification(cred.user);
    setCurrentUser(cred.user);
    setIsEmailVerified(false);
  };

  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    setCurrentUser(result.user);
    // Usuários autenticados pelo Google têm e-mail verificado pela própria conta Google
    setIsEmailVerified(Boolean(result.user.emailVerified));
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) {
      throw new Error('Nenhum usuário conectado para enviar a confirmação.');
    }
    await sendEmailVerification(auth.currentUser);
  };

  const reloadUser = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const refreshedUser = auth.currentUser;
    setCurrentUser(refreshedUser);
    const verified = Boolean(refreshedUser?.emailVerified);
    setIsEmailVerified(verified);

    // Atualiza localStorage
    if (refreshedUser) {
      const userData = {
        uid: refreshedUser.uid,
        email: refreshedUser.email,
        displayName: refreshedUser.displayName,
        emailVerified: verified,
        photoURL: refreshedUser.photoURL,
        lastLoginAt: new Date().toISOString(),
      };
      localStorage.setItem('erp_auth_user', JSON.stringify(userData));
    }
    return verified;
  };

  const logout = async () => {
    await signOut(auth);
    setCurrentUser(null);
    setIsEmailVerified(false);
    localStorage.removeItem('erp_auth_user');
  };

  const saveCustomApiKey = (key: string) => {
    localStorage.setItem('FIREBASE_API_KEY', key.trim());
    window.location.reload();
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        isEmailVerified,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        resendVerificationEmail,
        reloadUser,
        logout,
        isApiKeyConfigured,
        saveCustomApiKey,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }
  return context;
};
