import React, { useState } from 'react';
import { ProductGroup, ProductSubgroup, ProdutoOutput } from '../types';
import { storageService } from '../services/storageService';
import {
  FolderTree,
  FolderPlus,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Layers,
  Tag,
  ChevronRight,
  Package,
} from 'lucide-react';

interface ProductGroupsManagerProps {
  products: ProdutoOutput[];
}

export const ProductGroupsManager: React.FC<ProductGroupsManagerProps> = ({ products }) => {
  const [groups, setGroups] = useState<ProductGroup[]>(() => storageService.loadProductGroups());
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(
    groups[0]?.id || null
  );

  // Subgrupo
  const [newSubgroupName, setNewSubgroupName] = useState('');
  const [newSubgroupDesc, setNewSubgroupDesc] = useState('');

  const persistGroups = (newGroups: ProductGroup[]) => {
    setGroups(newGroups);
    storageService.saveProductGroups(newGroups);
  };

  const handleAddGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    const newGroup: ProductGroup = {
      id: `grp-${Date.now()}`,
      nome: newGroupName.trim(),
      descricao: newGroupDesc.trim() || undefined,
      ativo: true,
      ordem: groups.length + 1,
      dataCriacao: new Date().toISOString(),
      subgrupos: [],
    };

    const updated = [...groups, newGroup];
    persistGroups(updated);
    setSelectedGroupId(newGroup.id);
    setNewGroupName('');
    setNewGroupDesc('');
  };

  const handleDeleteGroup = (groupId: string) => {
    if (!window.confirm('Deseja realmente remover este grupo e seus subgrupos?')) return;
    const updated = groups.filter((g) => g.id !== groupId);
    persistGroups(updated);
    if (selectedGroupId === groupId) {
      setSelectedGroupId(updated[0]?.id || null);
    }
  };

  const handleAddSubgroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroupId || !newSubgroupName.trim()) return;

    const newSub: ProductSubgroup = {
      id: `sub-${Date.now()}`,
      groupId: selectedGroupId,
      nome: newSubgroupName.trim(),
      descricao: newSubgroupDesc.trim() || undefined,
      ativo: true,
      ordem: 1,
      dataCriacao: new Date().toISOString(),
    };

    const updated = groups.map((g) => {
      if (g.id !== selectedGroupId) return g;
      return {
        ...g,
        subgrupos: [...g.subgrupos, newSub],
      };
    });

    persistGroups(updated);
    setNewSubgroupName('');
    setNewSubgroupDesc('');
  };

  const handleDeleteSubgroup = (subgroupId: string) => {
    if (!selectedGroupId) return;
    const updated = groups.map((g) => {
      if (g.id !== selectedGroupId) return g;
      return {
        ...g,
        subgrupos: g.subgrupos.filter((s) => s.id !== subgroupId),
      };
    });
    persistGroups(updated);
  };

  const selectedGroup = groups.find((g) => g.id === selectedGroupId);

  // Contagem de produtos por grupo
  const getProductCountByGroup = (groupId: string) => {
    return products.filter((p) => p.groupId === groupId).length;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400">
            <FolderTree className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Grupos e Subgrupos de Mercadorias
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Taxonomia e categorização de estoque para relatórios e inventário fiscal
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Total de Grupos: <strong>{groups.length}</strong>
          </span>
        </div>
      </div>

      {/* Grid: Grupos na Esquerda, Subgrupos na Direita */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Painel Esquerdo: Lista de Grupos */}
        <div className="md:col-span-1 space-y-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-between">
              <span>Grupos Principais</span>
              <FolderPlus className="h-4 w-4 text-emerald-500" />
            </h3>

            {/* Form de adicionar grupo */}
            <form onSubmit={handleAddGroup} className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Nome do Novo Grupo..."
                className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl"
              />
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  placeholder="Descrição opcional..."
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </form>

            {/* Lista dos Grupos */}
            <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
              {groups.map((grp) => {
                const isSelected = grp.id === selectedGroupId;
                const prodCount = getProductCountByGroup(grp.id);
                return (
                  <div
                    key={grp.id}
                    onClick={() => setSelectedGroupId(grp.id)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
                        : 'bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="truncate">
                      <div className="text-xs font-bold truncate">{grp.nome}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex items-center space-x-2">
                        <span>{grp.subgrupos.length} subgrupos</span>
                        <span>•</span>
                        <span>{prodCount} produtos</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteGroup(grp.id);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-500 rounded"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <ChevronRight className={`h-4 w-4 ${isSelected ? 'text-emerald-600' : 'text-slate-400'}`} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Painel Direito: Subgrupos do Grupo Selecionado */}
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            {selectedGroup ? (
              <>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                      <span>{selectedGroup.nome}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-mono">
                        {selectedGroup.subgrupos.length} subgrupos
                      </span>
                    </h3>
                    {selectedGroup.descricao && (
                      <p className="text-xs text-slate-500 mt-0.5">{selectedGroup.descricao}</p>
                    )}
                  </div>
                </div>

                {/* Form de adicionar subgrupo */}
                <form onSubmit={handleAddSubgroup} className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                  <input
                    type="text"
                    value={newSubgroupName}
                    onChange={(e) => setNewSubgroupName(e.target.value)}
                    placeholder="Novo Subgrupo (ex: Notebooks)..."
                    className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl"
                  />
                  <input
                    type="text"
                    value={newSubgroupDesc}
                    onChange={(e) => setNewSubgroupDesc(e.target.value)}
                    placeholder="Descrição do subgrupo..."
                    className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl"
                  />
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Adicionar Subgrupo</span>
                  </button>
                </form>

                {/* Lista de Subgrupos */}
                <div className="space-y-2">
                  {selectedGroup.subgrupos.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      Nenhum subgrupo cadastrado neste grupo ainda.
                    </div>
                  ) : (
                    selectedGroup.subgrupos.map((sub) => (
                      <div
                        key={sub.id}
                        className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center space-x-2.5">
                          <Tag className="h-4 w-4 text-emerald-500" />
                          <div>
                            <span className="font-bold text-slate-900 dark:text-white">
                              {sub.nome}
                            </span>
                            {sub.descricao && (
                              <p className="text-[11px] text-slate-500">{sub.descricao}</p>
                            )}
                          </div>
                        </div>

                        <button
                          onClick={() => handleDeleteSubgroup(sub.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">
                Selecione um grupo ao lado para visualizar e gerenciar seus subgrupos.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
