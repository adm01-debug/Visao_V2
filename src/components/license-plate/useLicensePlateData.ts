import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export interface Vehicle {
  id: string;
  plate: string;
  owner_name: string | null;
  vehicle_type: string | null;
  color: string | null;
  list_type: string;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  user_id: string;
}

export interface PlateDetection {
  id: string;
  plate: string;
  camera_id: string | null;
  camera_name: string;
  confidence: number;
  timestamp: string;
  image_url?: string | null;
  is_blacklisted?: boolean;
  [key: string]: unknown;
}

export interface VeiculoArquivado {
  id: string;
  plate: string;
  owner_name: string | null;
  arquivado_em: string;
  arquivado_por: string;
  motivo: string | null;
  dono: string;
  dono_nome: string | null;
}

export interface VehicleFormData {
  plate: string;
  owner_name: string;
  vehicle_type: string;
  color: string;
  list_type: string;
  notes: string;
}

const soLetrasENumeros = (placa: string) => placa.toUpperCase().replace(/[^A-Z0-9]/g, '');

const DEFAULT_FORM: VehicleFormData = {
  plate: '',
  owner_name: '',
  vehicle_type: 'car',
  color: '',
  list_type: 'whitelist',
  notes: '',
};

export function useLicensePlateData() {
  const { toast } = useToast();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [detections, setDetections] = useState<PlateDetection[]>([]);
  const [arquivados, setArquivados] = useState<VeiculoArquivado[]>([]);
  const [erroArquivados, setErroArquivados] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [formData, setFormData] = useState<VehicleFormData>(DEFAULT_FORM);

  const fetchVehicles = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('registered_plates')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setVehicles(data ?? []);
    } catch {
      toast({ title: 'Erro ao carregar veículos', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const fetchArquivados = useCallback(async () => {
    const { data, error } = await supabase.rpc('listar_veiculos_arquivados');
    // PGRST202: banco ainda sem a função. Não há o que listar, e não é falha.
    setErroArquivados(!!error && error.code !== 'PGRST202');
    setArquivados(data ?? []);
    return data ?? [];
  }, []);

  const fetchDetections = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('plate_detections')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(100);
      if (error) throw error;
      setDetections(data ?? []);
    } catch {
      toast({ title: 'Erro ao carregar histórico', variant: 'destructive' });
    }
  }, [toast]);

  useEffect(() => {
    fetchVehicles();
    fetchArquivados();
    fetchDetections();
  }, [fetchVehicles, fetchArquivados, fetchDetections]);

  const handleSaveVehicle = async () => {
    try {
      if (editingVehicle) {
        const { error } = await supabase
          .from('registered_plates')
          .update({
            plate: formData.plate,
            owner_name: formData.owner_name || null,
            vehicle_type: formData.vehicle_type,
            color: formData.color || null,
            list_type: formData.list_type,
            notes: formData.notes || null,
          })
          .eq('id', editingVehicle.id);
        if (error) throw error;
        toast({ title: 'Veículo atualizado com sucesso!' });
      } else {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        const { error } = await supabase.from('registered_plates').insert([
          {
            plate: formData.plate,
            owner_name: formData.owner_name || null,
            vehicle_type: formData.vehicle_type,
            color: formData.color || null,
            list_type: formData.list_type,
            notes: formData.notes || null,
            user_id: user?.id ?? '',
          },
        ]);
        if (error) throw error;
        toast({ title: 'Veículo cadastrado com sucesso!' });
      }
      setIsAddDialogOpen(false);
      setEditingVehicle(null);
      setFormData(DEFAULT_FORM);
      fetchVehicles();
    } catch (err) {
      // 23505: a placa já existe. Se for uma arquivada, ela não aparece na lista de cadastrados.
      if ((err as { code?: string } | null)?.code !== '23505') {
        toast({ title: 'Erro ao salvar veículo', variant: 'destructive' });
        return;
      }
      const placa = soLetrasENumeros(formData.plate);
      const arquivada = (await fetchArquivados()).some((v) => soLetrasENumeros(v.plate) === placa);
      toast({
        title: arquivada ? 'Este veículo está arquivado' : 'Esta placa já foi cadastrada',
        description: arquivada
          ? 'Na aba Veículos, em Arquivados, use "Trazer de volta".'
          : 'Procure por ela na aba Veículos. Se não aparecer, está arquivada.',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteVehicle = async (id: string) => {
    if (
      !confirm(
        'Arquivar este veículo? Ele sai das listas e do reconhecimento, e um administrador consegue desfazer.'
      )
    )
      return;
    try {
      const { error } = await supabase.rpc('arquivar_cadastro', {
        _tabela: 'registered_plates',
        _id: id,
        _motivo: 'Veículo removido do cadastro',
      });
      if (error) throw error;
      toast({ title: 'Veículo arquivado. Um administrador consegue desfazer.' });
      fetchVehicles();
      fetchArquivados();
    } catch {
      toast({ title: 'Erro ao excluir veículo', variant: 'destructive' });
    }
  };

  const handleRestoreVehicle = async (id: string) => {
    const { data: voltou, error } = await supabase.rpc('desarquivar_cadastro', {
      _tabela: 'registered_plates',
      _id: id,
    });
    if (error || !voltou) {
      toast({ title: 'Não foi possível trazer o veículo de volta', variant: 'destructive' });
    } else {
      toast({ title: 'Veículo de volta ao cadastro' });
    }
    await Promise.all([fetchVehicles(), fetchArquivados()]);
  };

  const handleSearchDetections = async (query: string) => {
    if (!query.trim()) {
      fetchDetections();
      return;
    }
    try {
      const { data, error } = await supabase
        .from('plate_detections')
        .select('*')
        .ilike('plate', `%${query}%`)
        .order('timestamp', { ascending: false });
      if (error) throw error;
      setDetections(data ?? []);
    } catch {
      toast({ title: 'Erro na busca', variant: 'destructive' });
    }
  };

  const openEditDialog = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setFormData({
      plate: vehicle.plate,
      owner_name: vehicle.owner_name ?? '',
      vehicle_type: vehicle.vehicle_type ?? 'car',
      color: vehicle.color ?? '',
      list_type: vehicle.list_type,
      notes: vehicle.notes ?? '',
    });
    setIsAddDialogOpen(true);
  };

  const openAddDialog = () => {
    setFormData(DEFAULT_FORM);
    setEditingVehicle(null);
    setIsAddDialogOpen(true);
  };

  return {
    vehicles,
    arquivados,
    erroArquivados,
    fetchArquivados,
    handleRestoreVehicle,
    detections,
    isLoading,
    isAddDialogOpen,
    setIsAddDialogOpen,
    editingVehicle,
    formData,
    setFormData,
    fetchVehicles,
    fetchDetections,
    handleSaveVehicle,
    handleDeleteVehicle,
    handleSearchDetections,
    openEditDialog,
    openAddDialog,
  };
}
