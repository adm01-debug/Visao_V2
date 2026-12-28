import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useManagedFilters } from '@/hooks/useManagedFilters';
import { enfileirarSeOffline, estaOffline, MENSAGEM_NA_FILA } from '@/lib/offlineMutations';
import type { DbPerson, DbPersonInsert, Filters, ViewMode } from './types';

const defaultPeopleFilters: Filters = { search: '', activeOnly: false };

export function usePeopleData() {
  const { user } = useAuth();
  const [people, setPeople] = useState<DbPerson[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const { filters, setFilters } = useManagedFilters<Filters & { [key: string]: unknown }>({
    scope: 'people',
    defaults: defaultPeopleFilters,
    labels: { search: 'busca', activeOnly: 'apenas ativos' },
    isActive: (key, value) => (key === 'search' ? value !== '' : value === true),
  });
  const [selectedPerson, setSelectedPerson] = useState<DbPerson | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<DbPerson | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<DbPerson | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = viewMode === 'grid' ? 12 : 10;

  const loadPeople = useCallback(async () => {
    setLoading(true);
    try {
      // Arquivado continua carregado (marcado na tela) para poder ser reativado.
      const { data, error } = await supabase.from('registered_persons').select('*').order('name');

      if (error) throw error;
      setPeople(data || []);
    } catch {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPeople();
  }, [loadPeople]);

  const filteredPeople = useMemo(() => {
    return people.filter((person) => {
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const searchFields = [person.name, person.department, person.role]
          .filter(Boolean)
          .map((f) => f!.toLowerCase());
        if (!searchFields.some((f) => f.includes(query))) return false;
      }
      if (filters.activeOnly && !person.is_active) return false;
      return true;
    });
  }, [people, filters]);

  const totalPages = Math.ceil(filteredPeople.length / itemsPerPage);
  const paginatedPeople = filteredPeople.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleSavePerson = async (data: Partial<DbPersonInsert>) => {
    if (!user) return;
    // N-220: sem sinal o cadastro/edição não pode morrer no erro de rede. O id
    // nasce aqui para que a linha otimista e a que a fila reenviar sejam a mesma.
    if (estaOffline()) {
      if (editingPerson) {
        const atualizada = { ...editingPerson, ...data } as DbPerson;
        await enfileirarSeOffline({
          type: 'update',
          table: 'registered_persons',
          data: { id: editingPerson.id, ...data },
        });
        setPeople((antigas) => antigas.map((p) => (p.id === atualizada.id ? atualizada : p)));
      } else {
        const pendente = {
          ...data,
          id: crypto.randomUUID(),
          user_id: user.id,
        } as unknown as DbPerson;
        await enfileirarSeOffline({ type: 'create', table: 'registered_persons', data: pendente });
        setPeople((antigas) => [...antigas, pendente]);
      }
      toast.info(MENSAGEM_NA_FILA);
      setEditingPerson(null);
      return;
    }
    if (editingPerson) {
      const { error } = await supabase
        .from('registered_persons')
        .update(data)
        .eq('id', editingPerson.id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('registered_persons')
        .insert({ ...data, user_id: user.id } as DbPersonInsert);
      if (error) throw error;
    }
    loadPeople();
    setEditingPerson(null);
  };

  const handleDeletePerson = async () => {
    if (!deleteConfirm) return;
    // Registro nunca é apagado: fica inativo e sai da lista, para auditoria.
    if (estaOffline()) {
      const id = deleteConfirm.id;
      await enfileirarSeOffline({
        type: 'update',
        table: 'registered_persons',
        data: { id, is_active: false },
      });
      setPeople((antigas) => antigas.filter((p) => p.id !== id));
      toast.info(MENSAGEM_NA_FILA);
      setDeleteConfirm(null);
      setSelectedPerson(null);
      return;
    }
    try {
      const { error } = await supabase
        .from('registered_persons')
        .update({ is_active: false })
        .eq('id', deleteConfirm.id);
      if (error) throw error;
      toast.success('Pessoa arquivada');
      loadPeople();
    } catch {
      toast.error('Erro ao arquivar');
    } finally {
      setDeleteConfirm(null);
      setSelectedPerson(null);
    }
  };

  /** Cadastro arquivado volta a valer (reconhecer/autorizar) sem perder o histórico. */
  const handleRestorePerson = useCallback(
    async (person: DbPerson) => {
      if (estaOffline()) {
        await enfileirarSeOffline({
          type: 'update',
          table: 'registered_persons',
          data: { id: person.id, is_active: true },
        });
        setPeople((antigas) =>
          antigas.map((p) => (p.id === person.id ? { ...p, is_active: true } : p))
        );
        toast.info(MENSAGEM_NA_FILA);
        return;
      }
      try {
        const { error } = await supabase
          .from('registered_persons')
          .update({ is_active: true })
          .eq('id', person.id);
        if (error) throw error;
        toast.success('Pessoa reativada');
        await loadPeople();
      } catch {
        toast.error('Erro ao reativar');
      }
    },
    [loadPeople]
  );

  const stats = useMemo(
    () => ({
      total: people.length,
      active: people.filter((p) => p.is_active).length,
      inactive: people.filter((p) => !p.is_active).length,
    }),
    [people]
  );

  return {
    people,
    loading,
    viewMode,
    setViewMode,
    filters,
    setFilters,
    selectedPerson,
    setSelectedPerson,
    isFormOpen,
    setIsFormOpen,
    editingPerson,
    setEditingPerson,
    deleteConfirm,
    setDeleteConfirm,
    currentPage,
    setCurrentPage,
    filteredPeople,
    paginatedPeople,
    totalPages,
    stats,
    loadPeople,
    handleSavePerson,
    handleDeletePerson,
    handleRestorePerson,
  };
}
