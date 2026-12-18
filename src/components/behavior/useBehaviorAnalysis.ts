/* eslint-disable visao/no-hardcoded-colors -- Mapeamento de severidade para badges de toast (strings hex). */
import { useState, useMemo, useCallback, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { useAuth } from '@/contexts/AuthContext';
import { motivoDeErroDeEdge, motivoSincronoDeErro } from '@/lib/edgeErrorReason';
import { useFirstSnapshot } from '@/hooks/useFirstSnapshot';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

export interface BehavioralPattern {
  pattern_type: string;
  confidence: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  people_involved: number;
  estimated_duration_minutes: number;
  location: string;
  description: string;
  recommendation: string;
}

export interface BehaviorAnalysis {
  people_count: number;
  behavioral_patterns: BehavioralPattern[];
  productivity_score: number;
  zone_analysis: {
    productive_zones_occupied: number;
    idle_zones_occupied: number;
    empty_workstations: number;
  };
  alerts: { type: string; severity: string; message: string; action_required: boolean }[];
  summary: string;
  recommendations: string[];
}

export interface AnalysisRecord {
  id: string;
  cameraName: string;
  cameraId: string;
  analysis: BehaviorAnalysis;
  timestamp: string;
  imageUrl?: string;
}

export function useBehaviorAnalysis() {
  const { user } = useAuth();
  const userId = user?.id;

  const [selectedCamera, setSelectedCamera] = useState('all');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResults, setAnalysisResults] = useState<AnalysisRecord[]>([]);
  const [hasHydrated, setHasHydrated] = useState(false);
  const { capture: capturarSnapshot } = useFirstSnapshot();
  const queryClient = useQueryClient();

  const { data: cameras = [], isLoading: camerasLoading } = useQuery({
    queryKey: ['cameras-behavior'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cameras')
        .select('id, name, status, thumbnail, substream_url')
        .order('name');
      if (error) throw error;
      return data || [];
    },
  });

  // Carrega análises persistidas do Supabase como fallback quando não há nada em memória.
  // Se a edge function estiver deployada, "Analisar Agora" sobrescreve com resultado real.
  const { data: persistedAnalyses = [] } = useQuery({
    queryKey: ['behavior-analyses', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from('behavior_analyses')
        .select(
          'id, camera_id, camera_name, people_count, productivity_score, behavioral_patterns, zone_analysis, alerts, summary, recommendations, image_url, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    },
    enabled: !!userId,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (hasHydrated || persistedAnalyses.length === 0) return;
    const records: AnalysisRecord[] = persistedAnalyses.map((r) => ({
      id: r.id,
      cameraId: r.camera_id ?? 'persisted',
      cameraName: r.camera_name,
      imageUrl: r.image_url ?? undefined,
      timestamp: r.created_at,
      analysis: {
        people_count: r.people_count,
        productivity_score: r.productivity_score,
        behavioral_patterns: (r.behavioral_patterns as unknown as BehavioralPattern[]) ?? [],
        zone_analysis: (r.zone_analysis as BehaviorAnalysis['zone_analysis']) ?? {
          productive_zones_occupied: 0,
          idle_zones_occupied: 0,
          empty_workstations: 0,
        },
        alerts: (r.alerts as BehaviorAnalysis['alerts']) ?? [],
        summary: r.summary ?? '',
        recommendations: (r.recommendations as string[]) ?? [],
      },
    }));
    setAnalysisResults(records);
    setHasHydrated(true);
  }, [persistedAnalyses, hasHydrated]);

  const analyzeCamera = useCallback(
    async (cameraId: string, cameraName: string, imageUrl?: string) => {
      setIsAnalyzing(true);

      // A URL da imagem vinha de uma foto de banco de imagens da Unsplash quando
      // o chamador nao passava nenhuma: "analisar a camera" analisava um estoque
      // da internet. Sem imagem nao ha o que analisar — mas mandar o usuario
      // "gerar um instantaneo primeiro" era um beco sem saida: nenhuma camera
      // tem thumbnail e a captura (`useFirstSnapshot`) estava ligada so no
      // cadastro. Aqui ela e disparada na hora, a partir do HLS publico da
      // camera, e o motivo real aparece quando nao da.
      let finalImageUrl = imageUrl;
      if (!finalImageUrl) {
        const cam = cameras.find((c) => c.id === cameraId);
        // Câmera recém-cadastrada costuma não ter substream ainda. Sem ele, a
        // captura usa o stream principal por uma sessão efêmera do
        // `rtsp-preview`: a URL do cofre não desce ao browser (gate
        // check-no-plain-rtsp), então quem resolve é a edge, não aqui.
        let fallbackHlsUrl: string | null = null;
        let previewSessionId: string | null = null;
        if (cam && !cam.substream_url) {
          const { data: preview } = await supabase.functions.invoke('rtsp-preview', {
            body: { action: 'start', camera_id: cameraId },
          });
          const sessao = preview as { sessionId?: string; hlsUrl?: string } | null;
          if (sessao?.sessionId && sessao.hlsUrl) {
            previewSessionId = sessao.sessionId;
            fallbackHlsUrl = sessao.hlsUrl;
          }
        }
        let resultado: Awaited<ReturnType<typeof capturarSnapshot>>;
        try {
          resultado = await capturarSnapshot({
            cameraId,
            hlsUrl: cam?.substream_url ?? null,
            fallbackHlsUrl,
          });
        } finally {
          if (previewSessionId) {
            void supabase.functions.invoke('rtsp-preview', {
              body: { action: 'stop', sessionId: previewSessionId },
            });
          }
        }
        if (resultado.status === 'done' && resultado.publicUrl) {
          finalImageUrl = resultado.publicUrl;
          void queryClient.invalidateQueries({ queryKey: ['cameras-behavior'] });
        } else if (resultado.status === 'pending') {
          toast.error(
            `${cameraName}: sem stream HLS público, então não há como capturar imagem. Publique o stream no MediaMTX e tente de novo.`
          );
          setIsAnalyzing(false);
          return;
        } else {
          toast.error(
            `${cameraName}: falha ao capturar imagem da câmera${
              resultado.reason ? ` (${resultado.reason})` : ''
            }.`
          );
          setIsAnalyzing(false);
          return;
        }
      }

      let analysisData: BehaviorAnalysis;

      // A analise vem da edge `detect-behavior`. Quando ela falha, NAO se
      // fabrica resultado: o bloco catch chamava generateMockBehavior e o
      // registro simulado seguia para o insert em `behavior_analyses`, onde
      // ficava indistinguivel de analise real no historico. Hoje a edge falha
      // sempre, porque le LOVABLE_API_KEY e esse segredo nao existe em
      // producao — ou seja, toda analise gravada a partir daqui seria inventada.
      try {
        const { data, error } = await supabase.functions.invoke('detect-behavior', {
          body: { cameraId, cameraName, imageUrl: finalImageUrl },
        });
        if (error) throw error;
        if (!data?.success) throw new Error(data?.error || 'Analysis failed');
        analysisData = data.analysis as BehaviorAnalysis;
      } catch (err) {
        const motivo = await motivoDeErroDeEdge(err);
        logger.warn('detect-behavior indisponivel', { cameraName, motivo });
        toast.error(`Análise de comportamento indisponível: ${motivo}`);
        setIsAnalyzing(false);
        return;
      }

      const timestamp = new Date().toISOString();
      const record: AnalysisRecord = {
        id: crypto.randomUUID(),
        cameraName,
        cameraId,
        analysis: analysisData,
        timestamp,
        imageUrl: finalImageUrl,
      };

      setAnalysisResults((prev) => [record, ...prev].slice(0, 50));

      // Persiste no banco para sobreviver refresh / reuso entre sessões.
      if (userId) {
        void supabase
          .from('behavior_analyses')
          .insert({
            camera_id:
              cameraId && cameraId !== 'upload' && cameraId !== 'persisted' ? cameraId : null,
            camera_name: cameraName,
            user_id: userId,
            people_count: analysisData.people_count,
            productivity_score: analysisData.productivity_score,
            behavioral_patterns: analysisData.behavioral_patterns as unknown as Json,
            zone_analysis: analysisData.zone_analysis as unknown as Json,
            alerts: analysisData.alerts as unknown as Json,
            summary: analysisData.summary,
            recommendations: analysisData.recommendations as unknown as Json,
            image_url: finalImageUrl,
            created_at: timestamp,
          })
          .then(({ error: persistErr }) => {
            if (persistErr)
              logger.warn('behavior_analyses insert failed', { message: persistErr.message });
          });
      }

      toast.success(
        `Análise concluída: ${analysisData.behavioral_patterns.length} padrão(ões) detectado(s)`
      );
      setIsAnalyzing(false);
    },
    [userId, cameras, capturarSnapshot, queryClient]
  );

  const analyzeFromFile = useCallback(async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      setIsAnalyzing(true);
      const cameraName = 'Upload Manual';
      const cameraId = 'upload';
      try {
        let analysisData: BehaviorAnalysis | null = null;

        // Leitura do arquivo e chamada da edge em try/catch SEPARADOS: antes,
        // um arquivo de 0 byte ou ilegivel era anunciado como "Analise de
        // comportamento indisponivel", culpando o backend por um problema que
        // estava no arquivo escolhido pelo usuario.
        let base64: string;
        try {
          const reader = new FileReader();
          base64 = await new Promise<string>((resolve, reject) => {
            reader.onload = (ev) => resolve((ev.target?.result as string)?.split(',')[1] ?? '');
            reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
            reader.readAsDataURL(file);
          });
          if (!base64) throw new Error('Arquivo vazio');
        } catch (err) {
          const motivo = motivoSincronoDeErro(err);
          logger.warn('leitura de arquivo falhou (upload)', { motivo });
          toast.error(`Não foi possível ler a imagem escolhida: ${motivo}`);
          setIsAnalyzing(false);
          return;
        }

        try {
          const { data, error } = await supabase.functions.invoke('detect-behavior', {
            body: { imageBase64: base64, cameraId, cameraName },
          });
          if (error) throw error;
          if (!data.success) throw new Error(data.error);
          analysisData = data.analysis as BehaviorAnalysis;
        } catch (err) {
          // Mesmo motivo do analyzeCamera: nao fabricar e nao persistir.
          const motivo = await motivoDeErroDeEdge(err);
          logger.warn('detect-behavior indisponivel (upload)', { motivo });
          toast.error(`Análise de comportamento indisponível: ${motivo}`);
          setIsAnalyzing(false);
          return;
        }

        const timestamp = new Date().toISOString();
        const record: AnalysisRecord = {
          id: crypto.randomUUID(),
          cameraName,
          cameraId,
          analysis: analysisData,
          timestamp,
        };
        setAnalysisResults((prev) => [record, ...prev].slice(0, 50));
        if (userId) {
          void supabase.from('behavior_analyses').insert({
            camera_id: null,
            camera_name: cameraName,
            user_id: userId,
            people_count: analysisData.people_count,
            productivity_score: analysisData.productivity_score,
            behavioral_patterns: analysisData.behavioral_patterns as unknown as Json,
            zone_analysis: analysisData.zone_analysis as unknown as Json,
            alerts: analysisData.alerts as unknown as Json,
            summary: analysisData.summary,
            recommendations: analysisData.recommendations as unknown as Json,
            created_at: timestamp,
          });
        }
        toast.success('Análise de upload concluída');
      } catch {
        toast.error('Erro ao analisar imagem');
      } finally {
        setIsAnalyzing(false);
      }
    };
    input.click();
  }, [userId]);

  const stats = useMemo(() => {
    if (analysisResults.length === 0) return null;
    const allPatterns = analysisResults.flatMap((r) => r.analysis.behavioral_patterns || []);
    return {
      conversations: allPatterns.filter((p) => p.pattern_type === 'excessive_conversation').length,
      phones: allPatterns.filter((p) => p.pattern_type === 'cell_phone_usage').length,
      absences: allPatterns.filter((p) => p.pattern_type === 'prolonged_absence').length,
      avgScore: Math.round(
        analysisResults.reduce((s, r) => s + (r.analysis.productivity_score || 0), 0) /
          analysisResults.length
      ),
      totalPatterns: allPatterns.length,
    };
  }, [analysisResults]);

  const patternDistribution = useMemo(() => {
    const allPatterns = analysisResults.flatMap((r) => r.analysis.behavioral_patterns || []);
    const counts = new Map<string, number>();
    allPatterns.forEach((p) => counts.set(p.pattern_type, (counts.get(p.pattern_type) || 0) + 1));
    const colors = [
      'hsl(var(--primary))',
      'hsl(var(--destructive))',
      'hsl(38, 92%, 50%)',
      'hsl(280, 84%, 60%)',
      'hsl(160, 84%, 40%)',
      'hsl(200, 84%, 50%)',
    ];
    const PATTERN_LABELS: Record<string, string> = {
      excessive_conversation: 'Conversa Excessiva',
      cell_phone_usage: 'Uso de Celular',
      prolonged_absence: 'Ausência Prolongada',
      distraction: 'Distração',
      drowsiness: 'Sonolência',
      unauthorized_break: 'Pausa Não Autorizada',
      crowding: 'Aglomeração',
    };
    return Array.from(counts.entries()).map(([type, count], i) => ({
      name: PATTERN_LABELS[type] || type,
      value: count,
      color: colors[i % colors.length]!,
    }));
  }, [analysisResults]);

  const severityDistribution = useMemo(() => {
    const allPatterns = analysisResults.flatMap((r) => r.analysis.behavioral_patterns || []);
    const map = { low: 0, medium: 0, high: 0, critical: 0 };
    allPatterns.forEach((p) => {
      if (p.severity in map) map[p.severity as keyof typeof map]++;
    });
    return [
      { name: 'Baixo', value: map.low, fill: 'hsl(var(--success))' },
      { name: 'Médio', value: map.medium, fill: 'hsl(38, 92%, 50%)' },
      { name: 'Alto', value: map.high, fill: 'hsl(var(--destructive))' },
      { name: 'Crítico', value: map.critical, fill: 'hsl(0, 84%, 40%)' },
    ].filter((d) => d.value > 0);
  }, [analysisResults]);

  return {
    selectedCamera,
    setSelectedCamera,
    isAnalyzing,
    analysisResults,
    cameras,
    camerasLoading,
    analyzeCamera,
    analyzeFromFile,
    stats,
    patternDistribution,
    severityDistribution,
  };
}
