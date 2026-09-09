import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Mail, CheckCircle2, RefreshCw, LogOut, AlertTriangle, Send } from 'lucide-react';

export const EmailVerificationNotice: React.FC = () => {
  const { currentUser, reloadUser, resendVerificationEmail, logout } = useAuth();
  const [checking, setChecking] = useState<boolean>(false);
  const [resending, setResending] = useState<boolean>(false);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [resendCooldown, setResendCooldown] = useState<number>(0);

  const handleCheckVerification = async () => {
    setChecking(true);
    setFeedbackMessage(null);
    try {
      const isVerified = await reloadUser();
      if (isVerified) {
        setFeedbackMessage({
          type: 'success',
          text: 'E-mail verificado com sucesso! Carregando o sistema...',
        });
      } else {
        setFeedbackMessage({
          type: 'error',
          text: 'Seu e-mail ainda consta como não verificado. Por favor, clique no link recebido no e-mail e tente novamente.',
        });
      }
    } catch (err: any) {
      setFeedbackMessage({
        type: 'error',
        text: err?.message || 'Erro ao consultar status no Firebase.',
      });
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setResending(true);
    setFeedbackMessage(null);
    try {
      await resendVerificationEmail();
      setFeedbackMessage({
        type: 'success',
        text: 'Novo e-mail de verificação enviado! Verifique sua caixa de entrada e a pasta de spam.',
      });
      // Cooldown de 60 segundos
      setResendCooldown(60);
      const interval = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err: any) {
      let msg = 'Falha ao reenviar e-mail de confirmação.';
      if (err?.code === 'auth/too-many-requests') {
        msg = 'Muitas tentativas em curto período. Aguarde alguns instantes antes de reenviar.';
      }
      setFeedbackMessage({
        type: 'error',
        text: msg,
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Cabeçalho */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 shadow-inner">
            <Mail className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Validação de E-mail Obrigatória
          </h2>
          <p className="text-sm text-slate-400">
            Para sua segurança e conformidade, o acesso ao sistema requer confirmação de titularidade da conta.
          </p>
        </div>

        {/* Informação da Conta */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 text-center space-y-1">
          <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
            Conta Cadastrada
          </span>
          <div className="text-sm font-mono font-medium text-emerald-400 break-all">
            {currentUser?.email || 'e-mail não informado'}
          </div>
          <div className="pt-2 flex items-center justify-center space-x-1.5 text-xs text-amber-400 font-medium">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Aguardando clique no link de validação</span>
          </div>
        </div>

        {/* Mensagem de Feedback */}
        {feedbackMessage && (
          <div
            className={`p-3.5 rounded-xl text-xs flex items-start space-x-2 border ${
              feedbackMessage.type === 'success'
                ? 'bg-emerald-950/50 border-emerald-800 text-emerald-300'
                : 'bg-rose-950/50 border-rose-800 text-rose-300'
            }`}
          >
            {feedbackMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            )}
            <span className="flex-1">{feedbackMessage.text}</span>
          </div>
        )}

        {/* Instruções */}
        <div className="text-xs text-slate-400 space-y-1.5 bg-slate-800/30 p-3.5 rounded-xl border border-slate-800">
          <p className="font-semibold text-slate-300">Como proceder:</p>
          <ol className="list-decimal list-inside space-y-1">
            <li>Abra sua caixa postal no provedor de e-mail.</li>
            <li>Abra a mensagem enviada pelo Firebase e clique no link de validação.</li>
            <li>Retorne a esta tela e clique no botão abaixo para liberar seu acesso.</li>
          </ol>
        </div>

        {/* Ações */}
        <div className="space-y-3 pt-2">
          <button
            id="btn-verify-status"
            onClick={handleCheckVerification}
            disabled={checking}
            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold shadow-lg shadow-emerald-900/30 flex items-center justify-center space-x-2 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Consultando Firebase...' : 'Já confirmei meu e-mail (Verificar)'}</span>
          </button>

          <button
            id="btn-resend-verification"
            onClick={handleResend}
            disabled={resending || resendCooldown > 0}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-medium border border-slate-700 flex items-center justify-center space-x-2 transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {resendCooldown > 0
                ? `Aguarde ${resendCooldown}s para reenviar`
                : resending
                ? 'Reenviando...'
                : 'Reenviar e-mail de confirmação'}
            </span>
          </button>

          <button
            id="btn-auth-logout"
            onClick={logout}
            className="w-full py-2 px-4 rounded-xl text-xs text-slate-400 hover:text-rose-400 hover:bg-slate-800/50 flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair / Entrar com outra conta</span>
          </button>
        </div>

        {/* Rodapé informativo */}
        <p className="text-[11px] text-center text-slate-500">
          Não encontrou o e-mail? Verifique sua caixa de lixo eletrônico ou spam.
        </p>
      </div>
    </div>
  );
};
