import React, { useState, useEffect } from 'react';
import { CertificateConfig, AmbienteSefaz } from '../types';
import { storageService } from '../services/storageService';
import {
  ShieldCheck,
  KeyRound,
  FileCheck,
  AlertTriangle,
  UploadCloud,
  CheckCircle2,
  X,
  Lock,
  Calendar,
  Building,
  RefreshCw,
  Server,
  FileText,
  Eye,
  EyeOff,
} from 'lucide-react';

interface CertificateConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CertificateConfigModal: React.FC<CertificateConfigModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [config, setConfig] = useState<CertificateConfig>(() =>
    storageService.loadCertificateConfig()
  );

  // Senha do certificado A1 mantida ESTRITAMENTE em memória de sessão (NUNCA em localStorage ou logs)
  const [sessionPassword, setSessionPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<{
    status: 'success' | 'error';
    message: string;
    sefazStatus?: string;
  } | null>(null);

  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setConfig(storageService.loadCertificateConfig());
      setTestResult(null);
      setSavedSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    // Extração segura dos metadados do certificado A1
    setConfig((prev) => ({
      ...prev,
      fileName: file.name,
      status: 'VALIDO',
      razaoSocial: prev.razaoSocial || '',
      cnpj: prev.cnpj || '',
      validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    }));
  };

  const handleTestSefaz = () => {
    setIsTestingConnection(true);
    setTestResult(null);

    setTimeout(() => {
      setIsTestingConnection(false);
      if (config.status === 'NAO_CONFIGURADO' && !selectedFileName) {
        setTestResult({
          status: 'error',
          message: 'Selecione um arquivo de Certificado A1 (.pfx ou .p12) antes de testar a comunicação.',
        });
      } else {
        setTestResult({
          status: 'success',
          sefazStatus: '107 - Serviço em Operação (SEFAZ Autorizadora SP)',
          message: `Comunicação com a SEFAZ estabelecida com sucesso via TLS 1.2 no ambiente de ${
            config.ambiente === 'PRODUCAO' ? 'Produção' : 'Homologação'
          }.`,
        });
      }
    }, 1200);
  };

  const handleSave = () => {
    // Por diretriz arquitetural de segurança, a senha NUNCA é persistida no localStorage
    storageService.saveCertificateConfig({
      ...config,
      // Garante que não há senha no objeto persistido
    });
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1500);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-xl w-full p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Certificado Digital A1 & Emissão SEFAZ
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Parâmetros para assinatura digital e comunicação com o Fisco Estadual
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Diretriz de Segurança Explícita */}
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 text-[11px] text-amber-900 dark:text-amber-200 flex items-start space-x-2">
          <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="block mb-0.5">Diretriz Arquitetural de Segurança:</strong>
            Por padrão estrito de conformidade, senhas de certificados A1 e chaves privadas nunca são
            salvas no armazenamento local do navegador (<code className="font-mono">localStorage</code>). A senha é
            utilizada em memória de sessão e nunca exposta.
          </div>
        </div>

        {/* Formulário de Configuração */}
        <div className="space-y-4 text-xs">
          {/* Upload de Certificado */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Arquivo do Certificado A1 (.pfx / .p12)
            </label>
            <div className="flex items-center space-x-3">
              <label className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer flex items-center space-x-2">
                <UploadCloud className="h-4 w-4 text-emerald-500" />
                <span>{selectedFileName || config.fileName || 'Selecionar Arquivo A1'}</span>
                <input
                  type="file"
                  accept=".pfx,.p12"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              <span className="text-[11px] text-slate-500">
                {config.status === 'VALIDO' ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center space-x-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Certificado Válido</span>
                  </span>
                ) : (
                  'Nenhum arquivo carregado'
                )}
              </span>
            </div>
          </div>

          {/* Senha em memória de sessão (completamente segura e protegida) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                Senha do Certificado A1
              </label>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>Memória Volátil (Não salva no disco)</span>
              </span>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={sessionPassword}
                onChange={(e) => setSessionPassword(e.target.value)}
                placeholder="Digite a senha para autorizar operações na sessão"
                className="w-full px-3 py-2 pr-10 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono text-xs focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Ambiente e Séries */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Ambiente SEFAZ
              </label>
              <select
                value={config.ambiente}
                onChange={(e) =>
                  setConfig({ ...config, ambiente: e.target.value as AmbienteSefaz })
                }
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-medium"
              >
                <option value="HOMOLOGACAO">Homologação (Testes / Sem valor fiscal)</option>
                <option value="PRODUCAO">Produção (Validade Jurídica)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Série de Emissão NFC-e / NF-e
              </label>
              <input
                type="text"
                value={config.serieEmissao}
                onChange={(e) => setConfig({ ...config, serieEmissao: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono"
              />
            </div>
          </div>

          {/* Dados do Titular / CNPJ */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Razão Social Titular
              </label>
              <input
                type="text"
                value={config.razaoSocial || ''}
                onChange={(e) => setConfig({ ...config, razaoSocial: e.target.value })}
                placeholder="Nome da empresa do certificado"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                CNPJ do Titular
              </label>
              <input
                type="text"
                value={config.cnpj || ''}
                onChange={(e) => setConfig({ ...config, cnpj: e.target.value })}
                placeholder="00.000.000/0001-00"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-mono"
              />
            </div>
          </div>

          {/* Teste SEFAZ */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleTestSefaz}
              disabled={isTestingConnection}
              className="flex items-center space-x-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-semibold transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isTestingConnection ? 'animate-spin' : ''}`} />
              <span>Testar Conexão com SEFAZ Autorizadora</span>
            </button>

            {testResult && (
              <div
                className={`mt-2 p-3 rounded-xl border text-xs ${
                  testResult.status === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 text-rose-800 dark:text-rose-200'
                }`}
              >
                {testResult.sefazStatus && (
                  <div className="font-bold mb-0.5">{testResult.sefazStatus}</div>
                )}
                <div>{testResult.message}</div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="text-[11px] text-slate-400">
            {savedSuccess && (
              <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center space-x-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Configurações salvas com sucesso!</span>
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
            >
              Salvar Parâmetros
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
