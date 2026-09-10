// firebaseconfig.js
// Arquivo de configuração do Firebase para o Projeto ERP
// Projeto: meus-app-1d890 (567608132410)

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

/**
 * Credenciais do Projeto Firebase
 * Preencha o apiKey e appId obtidos no Console do Firebase:
 * https://console.firebase.google.com/project/meus-app-1d890/settings/general
 */
export const firebaseConfig = {
  apiKey:
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_FIREBASE_API_KEY) ||
    (typeof process !== 'undefined' && process.env && process.env.VITE_FIREBASE_API_KEY) ||
    (typeof window !== 'undefined' && localStorage.getItem('FIREBASE_API_KEY')) ||
    'AIzaSyDummyKeyForTestingOnly1234567890',
  authDomain:
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) ||
    'meus-app-1d890.firebaseapp.com',
  projectId:
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_FIREBASE_PROJECT_ID) ||
    'meus-app-1d890',
  storageBucket:
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) ||
    'meus-app-1d890.firebasestorage.app',
  messagingSenderId:
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID) ||
    '',
  appId:
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_FIREBASE_APP_ID) ||
    (typeof window !== 'undefined' && localStorage.getItem('FIREBASE_APP_ID')) ||
    '',
};

// Inicialização segura da instância do Firebase
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Configurações do Provedor Google
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export default firebaseConfig;
