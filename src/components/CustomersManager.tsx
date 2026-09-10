import React, { useState, useEffect, useMemo } from 'react';
import { Customer } from '../types';
import { storageService } from '../services/storageService';
import {
  Users,
  UserPlus,
  Search,
  Building2,
  User,
  Mail,
  Phone,
  MapPin,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Save,
  X,
  FileText,
} from 'lucide-react';
import { formatCurrencyBRL } from '../utils/calculator';

export const CustomersManager: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>(() => storageService.loadCustomers());
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'PF' | 'PJ'>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  // Sincroniza clientes com o banco PostgreSQL Neon associado ao Firebase UID autenticado
  useEffect(() => {
    let isMounted = true;
    storageService.loadCustomersAsync().then((remoteCustomers) => {
      if (isMounted && remoteCustomers && remoteCustomers.length > 0) {
        setCustomers(remoteCustomers);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // Form State
  const [tipoPessoa, setTipoPessoa] = useState<'PF' | 'PJ'>('PF');
  const [nomeRazaoSocial, setNomeRazaoSocial] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [rg, setRg] = useState('');
  const [inscricaoEstadual, setInscricaoEstadual] = useState('');
  const [inscricaoMunicipal, setInscricaoMunicipal] = useState('');
  const [isContribuinteIcms, setIsContribuinteIcms] = useState(false);
  const [isConsumidorFinal, setIsConsumidorFinal] = useState(true);
  const [customerTaxpayerStatus, setCustomerTaxpayerStatus] = useState<'CONTRIBUINTE' | 'NAO_CONTRIBUINTE' | 'ISENTO'>('NAO_CONTRIBUINTE');
  const [operationDestination, setOperationDestination] = useState<'CONSUMO_PROPRIO' | 'REVENDA' | 'INDUSTRIALIZACAO'>('CONSUMO_PROPRIO');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [cep, setCep] = useState('');
  const [logradouro, setLogradouro] = useState('');
  const [numero, setNumero] = useState('');
  const [complemento, setComplemento] = useState('');
  const [bairro, setBairro] = useState('');
  const [municipio, setMunicipio] = useState('');
  const [uf, setUf] = useState('SP');
  const [observacoes, setObservacoes] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [formError, setFormError] = useState('');

  const reloadData = () => {
    storageService.loadCustomersAsync().then((remote) => {
      setCustomers(remote);
    });
  };

  const handleOpenNew = () => {
    setEditingCustomer(null);
    setTipoPessoa('PF');
    setNomeRazaoSocial('');
    setNomeFantasia('');
    setCpfCnpj('');
    setRg('');
    setInscricaoEstadual('');
    setInscricaoMunicipal('');
    setIsContribuinteIcms(false);
    setIsConsumidorFinal(true);
    setCustomerTaxpayerStatus('NAO_CONTRIBUINTE');
    setOperationDestination('CONSUMO_PROPRIO');
    setEmail('');
    setTelefone('');
    setCep('');
    setLogradouro('');
    setNumero('');
    setComplemento('');
    setBairro('');
    setMunicipio('');
    setUf('SP');
    setObservacoes('');
    setAtivo(true);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cust: Customer) => {
    setEditingCustomer(cust);
    setTipoPessoa(cust.tipoPessoa);
    setNomeRazaoSocial(cust.nomeRazaoSocial);
    setNomeFantasia(cust.nomeFantasia || '');
    setCpfCnpj(cust.cpfCnpj);
    setRg(cust.rg || '');
    setInscricaoEstadual(cust.inscricaoEstadual || '');
    setInscricaoMunicipal(cust.inscricaoMunicipal || '');
    setIsContribuinteIcms(cust.isContribuinteIcms);
    setIsConsumidorFinal(cust.isConsumidorFinal);
    setCustomerTaxpayerStatus(cust.customerTaxpayerStatus === 'CONTRIBUINTE' ? 'CONTRIBUINTE' : cust.customerTaxpayerStatus === 'ISENTO' ? 'ISENTO' : 'NAO_CONTRIBUINTE');
    setOperationDestination(cust.operationDestination === 'REVENDA' ? 'REVENDA' : cust.operationDestination === 'INDUSTRIALIZACAO' ? 'INDUSTRIALIZACAO' : 'CONSUMO_PROPRIO');
    setEmail(cust.email);
    setTelefone(cust.telefone);
    setCep(cust.cep || '');
    setLogradouro(cust.logradouro || '');
    setNumero(cust.numero || '');
    setComplemento(cust.complemento || '');
    setBairro(cust.bairro || '');
    setMunicipio(cust.municipio);
    setUf(cust.uf);
    setObservacoes(cust.observacoes || '');
    setAtivo(cust.ativo);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Tem certeza que deseja desativar ou remover este cliente?')) {
      const updated = customers.filter((c) => c.id !== id);
      storageService.saveCustomers(updated);
      setCustomers(updated);
      // Remove do PostgreSQL Neon associado ao Firebase UID autenticado
      storageService.deleteCustomerFromBackend(id);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!nomeRazaoSocial.trim()) {
      setFormError(tipoPessoa === 'PF' ? 'Informe o Nome Completo.' : 'Informe a Razão Social.');
      return;
    }

    if (!cpfCnpj.trim()) {
      setFormError(tipoPessoa === 'PF' ? 'Informe o CPF do cliente.' : 'Informe o CNPJ da empresa.');
      return;
    }

    const newCustomer: Customer = {
      id: editingCustomer ? editingCustomer.id : `CLI-${Date.now().toString().slice(-6)}`,
      nomeRazaoSocial: nomeRazaoSocial.trim(),
      nomeFantasia: tipoPessoa === 'PJ' ? nomeFantasia.trim() : undefined,
      cpfCnpj: cpfCnpj.trim(),
      tipoPessoa,
      rg: tipoPessoa === 'PF' && rg ? rg.trim() : undefined,
      inscricaoEstadual: tipoPessoa === 'PJ' && inscricaoEstadual ? inscricaoEstadual.trim() : undefined,
      inscricaoMunicipal: tipoPessoa === 'PJ' && inscricaoMunicipal ? inscricaoMunicipal.trim() : undefined,
      isContribuinteIcms: tipoPessoa === 'PJ' ? isContribuinteIcms : false,
      isConsumidorFinal: isConsumidorFinal,
      customerTaxpayerStatus,
      finalConsumer: isConsumidorFinal,
      operationDestination,
      email: email.trim(),
      telefone: telefone.trim(),
      cep: cep.trim(),
      logradouro: logradouro.trim(),
      numero: numero.trim(),
      complemento: complemento.trim(),
      bairro: bairro.trim(),
      municipio: municipio.trim() || 'São Paulo',
      uf: uf.toUpperCase(),
      observacoes: observacoes.trim(),
      dataCadastro: editingCustomer ? editingCustomer.dataCadastro : new Date().toISOString(),
      ativo,
      totalCompras: editingCustomer?.totalCompras || 0,
      ultimaCompra: editingCustomer?.ultimaCompra,
    };

    let updatedList: Customer[];
    if (editingCustomer) {
      updatedList = customers.map((c) => (c.id === editingCustomer.id ? newCustomer : c));
    } else {
      updatedList = [newCustomer, ...customers];
    }

    storageService.saveCustomers(updatedList);
    setCustomers(updatedList);
    setIsModalOpen(false);

    // Persiste imediatamente no PostgreSQL Neon associado ao Firebase UID autenticado
    storageService.saveCustomerToBackend(newCustomer);
  };

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchesSearch =
        c.nomeRazaoSocial.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.nomeFantasia && c.nomeFantasia.toLowerCase().includes(searchTerm.toLowerCase())) ||
        c.cpfCnpj.includes(searchTerm) ||
        c.municipio.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesType = filterType === 'ALL' || c.tipoPessoa === filterType;

      return matchesSearch && matchesType;
    });
  }, [customers, searchTerm, filterType]);

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <Users className="w-6 h-6 text-emerald-500" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Cadastro de Clientes</h2>
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              {customers.length} cadastrados
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Gestão de Pessoa Física e Jurídica com parâmetros cadastrais e fiscais completos
          </p>
        </div>

        <button
          onClick={handleOpenNew}
          className="flex items-center justify-center space-x-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition-colors cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Novo Cliente</span>
        </button>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por nome, razão, CPF/CNPJ ou cidade..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center space-x-1.5 self-end sm:self-auto">
          <span className="text-slate-500 font-medium">Filtrar:</span>
          <button
            onClick={() => setFilterType('ALL')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
              filterType === 'ALL' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Todos ({customers.length})
          </button>
          <button
            onClick={() => setFilterType('PF')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
              filterType === 'PF' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Pessoa Física ({customers.filter((c) => c.tipoPessoa === 'PF').length})
          </button>
          <button
            onClick={() => setFilterType('PJ')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
              filterType === 'PJ' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Pessoa Jurídica ({customers.filter((c) => c.tipoPessoa === 'PJ').length})
          </button>
        </div>
      </div>

      {/* Tabela de Clientes */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Tipo</th>
                <th className="py-3 px-4">Nome / Razão Social</th>
                <th className="py-3 px-4">CPF / CNPJ</th>
                <th className="py-3 px-4">Contato</th>
                <th className="py-3 px-4">Localização</th>
                <th className="py-3 px-4">Fiscal</th>
                <th className="py-3 px-4 text-right">Compras</th>
                <th className="py-3 px-4 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Nenhum cliente encontrado com os filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => (
                  <tr key={cust.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4">
                      {cust.tipoPessoa === 'PF' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-500 border border-blue-500/20">
                          <User className="w-3 h-3 mr-1" /> PF
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 text-purple-500 border border-purple-500/20">
                          <Building2 className="w-3 h-3 mr-1" /> PJ
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-800 dark:text-slate-200">{cust.nomeRazaoSocial}</div>
                      {cust.nomeFantasia && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{cust.nomeFantasia}</div>
                      )}
                    </td>

                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">
                      {cust.cpfCnpj}
                      {cust.inscricaoEstadual && (
                        <div className="text-[10px] text-slate-400">IE: {cust.inscricaoEstadual}</div>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-1 text-slate-600 dark:text-slate-300">
                        <Mail className="w-3 h-3 text-slate-400" />
                        <span className="truncate max-w-[140px]">{cust.email || '-'}</span>
                      </div>
                      <div className="flex items-center space-x-1 text-slate-500 text-[11px]">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{cust.telefone || '-'}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-1 text-slate-700 dark:text-slate-300 font-medium">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{cust.municipio} - {cust.uf}</span>
                      </div>
                      {cust.logradouro && (
                        <div className="text-[10px] text-slate-400 truncate max-w-[150px]">
                          {cust.logradouro}, {cust.numero || 's/n'}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="space-y-0.5">
                        <span className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-semibold ${
                          cust.isContribuinteIcms ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                        }`}>
                          {cust.isContribuinteIcms ? 'Contribuinte' : 'Não Contribuinte'}
                        </span>
                        <div>
                          <span className="text-[10px] text-slate-400">
                            {cust.isConsumidorFinal ? 'Consumidor Final' : 'Revenda/Ind'}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                        {formatCurrencyBRL(cust.totalCompras || 0)}
                      </div>
                      {cust.ultimaCompra && (
                        <div className="text-[10px] text-slate-400">
                          {new Date(cust.ultimaCompra).toLocaleDateString('pt-BR')}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center space-x-1.5">
                        <button
                          onClick={() => handleOpenEdit(cust)}
                          title="Editar Cliente"
                          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-emerald-500 transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(cust.id)}
                          title="Excluir Cliente"
                          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-rose-500 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal / Formulário Dinâmico PF vs PJ */}
      {isModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center space-x-2">
                <Users className="w-5 h-5 text-emerald-500" />
                <h3 className="font-bold text-slate-900 dark:text-white">
                  {editingCustomer ? 'Editar Cliente' : 'Novo Cadastro de Cliente'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-500 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Seletor Dinâmico PF vs PJ */}
              <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <span className="font-bold text-slate-700 dark:text-slate-300">Tipo de Pessoa:</span>
                <label className="flex items-center space-x-1.5 cursor-pointer font-medium">
                  <input
                    type="radio"
                    name="tipoPessoa"
                    checked={tipoPessoa === 'PF'}
                    onChange={() => {
                      setTipoPessoa('PF');
                      setIsContribuinteIcms(false);
                      setIsConsumidorFinal(true);
                      setCustomerTaxpayerStatus('NAO_CONTRIBUINTE');
                    }}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Pessoa Física (PF)</span>
                </label>
                <label className="flex items-center space-x-1.5 cursor-pointer font-medium">
                  <input
                    type="radio"
                    name="tipoPessoa"
                    checked={tipoPessoa === 'PJ'}
                    onChange={() => {
                      setTipoPessoa('PJ');
                      setIsContribuinteIcms(true);
                      setCustomerTaxpayerStatus('CONTRIBUINTE');
                    }}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Pessoa Jurídica (PJ)</span>
                </label>
              </div>

              {/* Campos Básicos Dinâmicos */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {tipoPessoa === 'PF' ? 'Nome Completo *' : 'Razão Social *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={nomeRazaoSocial}
                    onChange={(e) => setNomeRazaoSocial(e.target.value)}
                    placeholder={tipoPessoa === 'PF' ? 'Ex: Carlos Eduardo da Silva' : 'Ex: ABC Comércio e Distribuição Ltda'}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  />
                </div>

                {tipoPessoa === 'PJ' ? (
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Nome Fantasia
                    </label>
                    <input
                      type="text"
                      value={nomeFantasia}
                      onChange={(e) => setNomeFantasia(e.target.value)}
                      placeholder="Ex: ABC Express"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      RG (Opcional)
                    </label>
                    <input
                      type="text"
                      value={rg}
                      onChange={(e) => setRg(e.target.value)}
                      placeholder="Ex: 12.345.678-9"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {tipoPessoa === 'PF' ? 'CPF *' : 'CNPJ *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={cpfCnpj}
                    onChange={(e) => setCpfCnpj(e.target.value)}
                    placeholder={tipoPessoa === 'PF' ? '000.000.000-00' : '00.000.000/0001-00'}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-slate-800 dark:text-slate-200"
                  />
                </div>

                {tipoPessoa === 'PJ' && (
                  <>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Inscrição Estadual (IE)
                      </label>
                      <input
                        type="text"
                        value={inscricaoEstadual}
                        onChange={(e) => setInscricaoEstadual(e.target.value)}
                        placeholder="Ex: 123.456.789.110 ou ISENTO"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Inscrição Municipal (IM)
                      </label>
                      <input
                        type="text"
                        value={inscricaoMunicipal}
                        onChange={(e) => setInscricaoMunicipal(e.target.value)}
                        placeholder="Opcional"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Parâmetros Fiscais & Destino */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <span className="font-bold text-slate-800 dark:text-slate-200 block">Enquadramento Tributário / Operação</span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Contribuinte ICMS</label>
                    <select
                      value={isContribuinteIcms ? 'SIM' : 'NAO'}
                      onChange={(e) => {
                        const val = e.target.value === 'SIM';
                        setIsContribuinteIcms(val);
                        setCustomerTaxpayerStatus(val ? 'CONTRIBUINTE' : 'NAO_CONTRIBUINTE');
                      }}
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                    >
                      <option value="SIM">Sim (Contribuinte ICMS)</option>
                      <option value="NAO">Não (Não Contribuinte / Isento)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Destinação da Mercadoria</label>
                    <select
                      value={isConsumidorFinal ? 'FINAL' : 'REVENDA'}
                      onChange={(e) => {
                        const isFinal = e.target.value === 'FINAL';
                        setIsConsumidorFinal(isFinal);
                        setOperationDestination(isFinal ? 'CONSUMO_PROPRIO' : 'REVENDA');
                      }}
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                    >
                      <option value="FINAL">Consumidor Final (Uso/Consumo)</option>
                      <option value="REVENDA">Revenda / Comercialização</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Finalidade da Operação</label>
                    <select
                      value={operationDestination}
                      onChange={(e) => setOperationDestination(e.target.value as any)}
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                    >
                      <option value="CONSUMO_PROPRIO">Consumo Próprio</option>
                      <option value="REVENDA">Revenda</option>
                      <option value="INDUSTRIALIZACAO">Industrialização</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Contatos */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">E-mail</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contato@empresa.com"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Telefone / WhatsApp</label>
                  <input
                    type="text"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    placeholder="(11) 99999-8888"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              {/* Endereço */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-1">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">CEP</label>
                  <input
                    type="text"
                    value={cep}
                    onChange={(e) => setCep(e.target.value)}
                    placeholder="00000-000"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Logradouro</label>
                  <input
                    type="text"
                    value={logradouro}
                    onChange={(e) => setLogradouro(e.target.value)}
                    placeholder="Rua, Avenida, etc."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Número</label>
                  <input
                    type="text"
                    value={numero}
                    onChange={(e) => setNumero(e.target.value)}
                    placeholder="123"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Bairro</label>
                  <input
                    type="text"
                    value={bairro}
                    onChange={(e) => setBairro(e.target.value)}
                    placeholder="Bairro"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Cidade</label>
                  <input
                    type="text"
                    value={municipio}
                    onChange={(e) => setMunicipio(e.target.value)}
                    placeholder="São Paulo"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">UF</label>
                  <select
                    value={uf}
                    onChange={(e) => setUf(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold"
                  >
                    {['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'].map((sigla) => (
                      <option key={sigla} value={sigla}>{sigla}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Observações Comerciais</label>
                <textarea
                  rows={2}
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Informações adicionais, limites ou restrições..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                />
              </div>

              {/* Botões de Ação */}
              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex items-center space-x-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingCustomer ? 'Salvar Alterações' : 'Cadastrar Cliente'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
