/**
 * VISÃO - Sistema de Vigilância Inteligente
 * Hook: useFaceRecognition - Gerenciamento de reconhecimento facial
 */

import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

/** Linha de `registered_persons` — a tabela real de pessoas cadastradas. */
/**
 * Contador de canais em escopo de modulo: `useRef` zera a cada montagem e o
 * StrictMode remonta no mesmo milissegundo, entao o nome fixo fazia
 * `supabase.channel()` devolver o canal ja inscrito e o `.on()` seguinte
 * estourava com "cannot add postgres_changes callbacks ... after subscribe()".
 */
let channelSeq = 0;

export interface KnownFace {
  id: string;
  name: string;
  role?: string;
  department?: string;
  list_type: 'whitelist' | 'blacklist' | 'vip' | 'unknown';
  notes?: string;
  /** `registered_persons.photo_url` (bucket `person-photos`). */
  image_url?: string;
  /** `registered_persons.face_encoding` (jsonb). */
  encoding?: number[];
  created_at: string;
  updated_at?: string;
  is_active: boolean;
}

/** Linha de `recognition_logs` já enriquecida com nome da pessoa e da câmera. */
export interface FaceDetection {
  id: string;
  camera_id: string;
  camera_name: string;
  person_id?: string;
  person_name?: string;
  confidence: number;
  timestamp: string;
  image_url?: string;
  is_known: boolean;
  list_type?: string;
}

export interface UseFaceRecognitionReturn {
  knownFaces: KnownFace[];
  detections: FaceDetection[];
  isLoading: boolean;
  error: string | null;
  fetchKnownFaces: () => Promise<void>;
  fetchDetections: (limit?: number) => Promise<void>;
  addPerson: (person: Omit<KnownFace, 'id' | 'created_at' | 'is_active'>) => Promise<boolean>;
  updatePerson: (id: string, person: Partial<KnownFace>) => Promise<boolean>;
  deletePerson: (id: string) => Promise<boolean>;
  uploadFaceImage: (file: File) => Promise<string | null>;
  searchPerson: (query: string) => KnownFace[];
  getBlacklist: () => KnownFace[];
  getWhitelist: () => KnownFace[];
  getVIPs: () => KnownFace[];
}

export function useFaceRecognition(): UseFaceRecognitionReturn {
  const { toast } = useToast();
  const [knownFaces, setKnownFaces] = useState<KnownFace[]>([]);
  const [detections, setDetections] = useState<FaceDetection[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchKnownFaces = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('registered_persons')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setKnownFaces((data ?? []) as unknown as KnownFace[]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar faces';
      setError(message);
      toast({
        title: 'Erro',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const fetchDetections = useCallback(async (limit = 100) => {
    setIsLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from('recognition_logs')
        .select(
          'id, camera_id, person_id, confidence, recognized, timestamp, image_url, registered_persons(name, list_type), cameras(name)'
        )
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (fetchError) throw fetchError;

      setDetections(
        (data ?? []).map((row) => {
          const r = row as unknown as {
            id: string;
            camera_id: string | null;
            person_id: string | null;
            confidence: number | null;
            recognized: boolean;
            timestamp: string;
            image_url: string | null;
            registered_persons: { name: string; list_type: string | null } | null;
            cameras: { name: string } | null;
          };
          return {
            id: r.id,
            camera_id: r.camera_id ?? '',
            camera_name: r.cameras?.name ?? 'Câmera desconhecida',
            person_id: r.person_id ?? undefined,
            person_name: r.registered_persons?.name ?? undefined,
            confidence: r.confidence ?? 0,
            timestamp: r.timestamp,
            image_url: r.image_url ?? undefined,
            is_known: r.recognized,
            list_type: r.registered_persons?.list_type ?? undefined,
          };
        })
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar detecções';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const uploadFaceImage = useCallback(
    async (file: File): Promise<string | null> => {
      try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
        const filePath = `faces/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('person-photos')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from('person-photos').getPublicUrl(filePath);
        return data.publicUrl;
      } catch (_err) {
        toast({
          title: 'Erro no upload',
          description: 'Não foi possível fazer upload da imagem',
          variant: 'destructive',
        });
        return null;
      }
    },
    [toast]
  );

  const addPerson = useCallback(
    async (person: Omit<KnownFace, 'id' | 'created_at' | 'is_active'>) => {
      setIsLoading(true);
      try {
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) throw new Error('Sessão expirada');

        const { error: insertError } = await supabase.from('registered_persons').insert([
          {
            user_id: userData.user.id,
            name: person.name,
            role: person.role ?? null,
            department: person.department ?? null,
            list_type: person.list_type,
            notes: person.notes ?? null,
            photo_url: person.image_url ?? null,
            face_encoding: (person.encoding ?? null) as never,
            is_active: true,
          },
        ]);

        if (insertError) throw insertError;

        toast({ title: 'Pessoa cadastrada com sucesso!' });
        await fetchKnownFaces();
        return true;
      } catch (_err) {
        toast({
          title: 'Erro',
          description: 'Não foi possível cadastrar pessoa',
          variant: 'destructive',
        });
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchKnownFaces, toast]
  );

  const updatePerson = useCallback(
    async (id: string, person: Partial<KnownFace>) => {
      setIsLoading(true);
      try {
        const { error: updateError } = await supabase
          .from('registered_persons')
          .update({
            ...(person.name !== undefined && { name: person.name }),
            ...(person.role !== undefined && { role: person.role }),
            ...(person.department !== undefined && { department: person.department }),
            ...(person.list_type !== undefined && { list_type: person.list_type }),
            ...(person.notes !== undefined && { notes: person.notes }),
            ...(person.image_url !== undefined && { photo_url: person.image_url }),
            ...(person.encoding !== undefined && { face_encoding: person.encoding as never }),
            ...(person.is_active !== undefined && { is_active: person.is_active }),
            updated_at: new Date().toISOString(),
          })
          .eq('id', id);

        if (updateError) throw updateError;

        toast({ title: 'Pessoa atualizada com sucesso!' });
        await fetchKnownFaces();
        return true;
      } catch (_err) {
        toast({
          title: 'Erro',
          description: 'Não foi possível atualizar pessoa',
          variant: 'destructive',
        });
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchKnownFaces, toast]
  );

  const deletePerson = useCallback(
    async (id: string) => {
      setIsLoading(true);
      try {
        const { error: deleteError } = await supabase
          .from('registered_persons')
          .delete()
          .eq('id', id);

        if (deleteError) throw deleteError;

        toast({ title: 'Pessoa excluída com sucesso!' });
        await fetchKnownFaces();
        return true;
      } catch (_err) {
        toast({
          title: 'Erro',
          description: 'Não foi possível excluir pessoa',
          variant: 'destructive',
        });
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchKnownFaces, toast]
  );

  const searchPerson = useCallback(
    (query: string): KnownFace[] => {
      const lowerQuery = query.toLowerCase();
      return knownFaces.filter(
        (f) =>
          f.name.toLowerCase().includes(lowerQuery) ||
          f.department?.toLowerCase().includes(lowerQuery) ||
          f.notes?.toLowerCase().includes(lowerQuery)
      );
    },
    [knownFaces]
  );

  const getBlacklist = useCallback(
    () => knownFaces.filter((f) => f.list_type === 'blacklist'),
    [knownFaces]
  );

  const getWhitelist = useCallback(
    () => knownFaces.filter((f) => f.list_type === 'whitelist'),
    [knownFaces]
  );

  const getVIPs = useCallback(() => knownFaces.filter((f) => f.list_type === 'vip'), [knownFaces]);

  // registered_persons esta na publicacao realtime; recognition_logs saiu dela
  // de proposito (volume alto), entao as deteccoes sao recarregadas sob demanda.
  useEffect(() => {
    const channel = supabase
      .channel(`registered-persons-changes-${++channelSeq}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registered_persons' }, () => {
        void fetchKnownFaces();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchKnownFaces]);

  return {
    knownFaces,
    detections,
    isLoading,
    error,
    fetchKnownFaces,
    fetchDetections,
    addPerson,
    updatePerson,
    deletePerson,
    uploadFaceImage,
    searchPerson,
    getBlacklist,
    getWhitelist,
    getVIPs,
  };
}
