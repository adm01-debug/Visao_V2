/**
 * VISÃƒO - usePPEDetection (Refactored)
 * Composing from sub-hooks: usePPEVisionAI, usePPELocalML
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { useMLModels } from './useMLModels';
import { usePPEVisionAI } from './ppe/usePPEVisionAI';
import { usePPELocalML } from './ppe/usePPELocalML';
import { supabase } from '@/integrations/supabase/client';
import type { TablesUpdate } from '@/integrations/supabase/types';
import { useAuth } from '@/contexts/AuthContext';
import {
  PPEType,
  PPEConfig,
  PPEZone,
  PPEViolation,
  PPEStats,
  PersonPPEDetection,
  PPE_TYPES,
  PPE_LABELS,
  DEFAULT_PPE_CONFIG,
} from './ppe/types';
import type { PPEZoneConfig } from './ppe/types';

// Re-export types for consumers
export type {
  PPEType,
  PPEConfig,
  PPEZone,
  PPEViolation,
  PPEStats,
  PersonPPEDetection,
  PPEZoneConfig,
};
export type { PPEItem, PPEStatus } from './ppe/types';
export { PPE_TYPES, PPE_LABELS };

export interface UsePPEDetectionOptions {
  onViolation?: (violation: PPEViolation) => void;
  onCompliance?: (detection: PersonPPEDetection) => void;
  onError?: (error: Error) => void;
}

export function usePPEDetection(options: UsePPEDetectionOptions = {}) {
  const { onViolation, onCompliance, onError } = options;
  const { user } = useAuth();
  const userId = user?.id;

  const [config, setConfig] = useState<PPEConfig>(DEFAULT_PPE_CONFIG);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detections, setDetections] = useState<PersonPPEDetection[]>([]);
  const [zones, setZones] = useState<PPEZone[]>([]);
  const [violations, setViolations] = useState<PPEViolation[]>([]);
  const [stats, setStats] = useState<PPEStats>({
    totalDetections: 0,
    compliantCount: 0,
    violationCount: 0,
    complianceRate: 100,
    byPPEType: {} as Record<PPEType, { detected: number; missing: number }>,
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const trackingCache = useRef<Map<string, { lastSeen: number; trackingId: string }>>(new Map());
  const loadTriggered = useRef(false);
  const erroVisionRef = useRef<string | null>(null);

  const {
    detectObjects,
    detectPersons,
    isReady: mlReady,
    loadModel,
    error: mlError,
  } = useMLModels({ models: ['coco-ssd'], autoLoad: false });

  // Falha ao carregar o modelo (coco-ssd) nÃ£o pode ser silenciosa: repassa ao chamador pelo
  // onError jÃ¡ existente, uma vez por mudanÃ§a de erro (ref evita disparar a cada render).
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  useEffect(() => {
    if (mlError)
      onErrorRef.current?.(new Error(`Falha ao carregar o modelo de detecÃ§Ã£o: ${mlError}`));
  }, [mlError]);
  const { detectWithVisionAI } = usePPEVisionAI({
    onError: (mensagem) => {
      // Um aviso por motivo: mostra que a analise visual caiu em vez de exibir
      // "todos sem EPI".
      if (erroVisionRef.current !== mensagem) {
        erroVisionRef.current = mensagem;
        toast.warning(`Analise visual falhou: ${mensagem}`);
      }
    },
  });
  const { detectWithLocalML } = usePPELocalML();

  // `ppe_configs` e por camera (N-073). A aba de configuracao ja gravava nela,
  // mas nada lia: confianca, intervalo, alerta e tolerancia nunca chegavam a
  // deteccao. A config e lida por camera e aplicada no `detectPPE`.
  type ConfigCamera = { enabled: boolean } & Partial<Omit<PPEConfig, 'useVisionAI'>>;
  const configPorCamera = useRef<Map<string, ConfigCamera>>(new Map());
  const carregarConfigDaCamera = useCallback(async (cameraId: string): Promise<ConfigCamera> => {
    if (configPorCamera.current.has(cameraId)) return configPorCamera.current.get(cameraId)!;
    const { data, error } = await supabase
      .from('ppe_configs')
      .select(
        'enabled, min_confidence, detection_interval_ms, alert_on_violation, save_violations, grace_period_seconds'
      )
      .eq('camera_id', cameraId)
      .maybeSingle();
    const cfg =
      error || !data
        ? { enabled: true }
        : {
            enabled: data.enabled ?? true,
            confidenceThreshold: Number(
              data.min_confidence ?? DEFAULT_PPE_CONFIG.confidenceThreshold
            ),
            detectionInterval: data.detection_interval_ms ?? DEFAULT_PPE_CONFIG.detectionInterval,
            alertOnViolation: data.alert_on_violation ?? DEFAULT_PPE_CONFIG.alertOnViolation,
            saveViolations: data.save_violations ?? DEFAULT_PPE_CONFIG.saveViolations,
            gracePeriodMs:
              (data.grace_period_seconds ?? DEFAULT_PPE_CONFIG.gracePeriodMs / 1000) * 1000,
          };
    configPorCamera.current.set(cameraId, cfg);
    return cfg;
  }, []);

  // `ppe_zones` era CRUD sem leitor: as zonas gravadas nunca eram avaliadas e a
  // deteccao sempre usava o padrao capacete+colete. Agora a camera recebe as
  // zonas ativas dela (cache curto, invalido pelo loadZones).
  const zonasPorCamera = useRef<Map<string, PPEZone[]>>(new Map());
  const carregarZonasDaCamera = useCallback(async (cameraId: string): Promise<PPEZone[]> => {
    const emCache = zonasPorCamera.current.get(cameraId);
    if (emCache) return emCache;
    const { data, error } = await supabase
      .from('ppe_zones')
      .select(
        'id, name, camera_id, required_ppe, alert_on_violation, grace_period_seconds, polygon, created_at'
      )
      .eq('camera_id', cameraId)
      .eq('active', true)
      .order('name');
    if (error) return [];
    const zonas = (data ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      cameraId: r.camera_id ?? '',
      requiredPPE: (r.required_ppe ?? []) as PPEType[],
      alertEnabled: r.alert_on_violation ?? true,
      gracePeriodSeconds: r.grace_period_seconds ?? 5,
      polygon: (r.polygon as { x: number; y: number }[] | null) ?? undefined,
      createdAt: new Date(r.created_at ?? 0),
    }));
    zonasPorCamera.current.set(cameraId, zonas);
    return zonas;
  }, []);

  // Main detection
  const detectPPE = useCallback(
    async (video: HTMLVideoElement, zoneConfig?: PPEZone): Promise<PersonPPEDetection[]> => {
      if (!video || video.readyState < 2) return [];

      // Lazy-load COCO-SSD once per session (CSP/erro = Ãºltima tentativa)
      if (!loadTriggered.current) {
        loadTriggered.current = true;
        void loadModel('coco-ssd');
      }
      if (!mlReady) return [];
      const results: PersonPPEDetection[] = [];
      const zonasDaCamera = zoneConfig?.cameraId
        ? await carregarZonasDaCamera(zoneConfig.cameraId)
        : [];
      const zonaAvaliada =
        zoneConfig?.requiredPPE?.length || zonasDaCamera.length === 0
          ? zoneConfig
          : zonasDaCamera[0];
      const requiredPPE = zonaAvaliada?.requiredPPE ?? ['helmet', 'vest'];

      // Config da camera (ppe_configs). Camera desabilitada nao detecta.
      const cfgCamera = zoneConfig?.cameraId
        ? await carregarConfigDaCamera(zoneConfig.cameraId)
        : ({ enabled: true, ...config } as ConfigCamera);
      if (!cfgCamera.enabled) return [];

      try {
        const persons = await detectPersons(video);
        const allObjects = await detectObjects(video);
        if (persons.length === 0) return [];

        for (const person of persons) {
          const [x, y, width, height] = person.bbox;
          const personKey = `${Math.round(x / 50)}-${Math.round(y / 50)}`;
          let trackingId: string;
          const cached = trackingCache.current.get(personKey);
          if (cached && Date.now() - cached.lastSeen < 2000) {
            trackingId = cached.trackingId;
          } else {
            trackingId = `ppe-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
          }
          trackingCache.current.set(personKey, { lastSeen: Date.now(), trackingId });

          let items = config.useVisionAI
            ? await (async () => {
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) return [];
                ctx.drawImage(video, x, y, width, height, 0, 0, width, height);
                return detectWithVisionAI(
                  canvas.toDataURL('image/jpeg', 0.8).split(',')[1] ?? '',
                  requiredPPE as PPEType[]
                );
              })()
            : [];

          if (items.length === 0 && mlReady) {
            items = await detectWithLocalML(
              video,
              { x, y, width, height },
              allObjects,
              requiredPPE as PPEType[]
            );
          }

          const missingItems = items.filter((i) => i.status === 'missing').map((i) => i.type);
          // Menor confianca entre os itens que faltaram (null = IA nao soube dizer).
          // Antes gravava o LIMIAR, como se a deteccao tivesse essa certeza exata.
          const confiancas = items
            .filter(
              (i) => i.status === 'missing' && i.confidence !== null && i.confidence !== undefined
            )
            .map((i) => i.confidence as number);
          const confiancaViolacao = confiancas.length > 0 ? Math.min(...confiancas) : null;
          const isCompliant =
            missingItems.length === 0 &&
            items.filter((i) => i.status === 'detected').length >= requiredPPE.length * 0.5;

          const detection: PersonPPEDetection = {
            personId: `person-${results.length}`,
            trackingId,
            box: { x, y, width, height },
            items,
            isCompliant,
            missingItems,
            timestamp: new Date(),
            cameraId: zoneConfig?.cameraId,
            zoneId: zoneConfig?.id,
          };
          results.push(detection);

          if (isCompliant) {
            onCompliance?.(detection);
          } else if (
            missingItems.length > 0 &&
            (cfgCamera.alertOnViolation ?? config.alertOnViolation)
          ) {
            const violation: PPEViolation = {
              id: `viol-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
              personId: detection.personId,
              zoneId: zonaAvaliada?.id || 'default',
              zoneName: zonaAvaliada?.name || 'Ãrea Geral',
              cameraId: zoneConfig?.cameraId || 'unknown',
              missingItems,
              timestamp: new Date(),
              acknowledged: false,
            };
            onViolation?.(violation);
            if (!zonaAvaliada?.alertEnabled) continue;
            setViolations((prev) => [violation, ...prev].slice(0, 100));
            // `ppe_violations` era a aba de historico do painel e nada gravava la.
            // Zone id sintetico ('default') nao existe na tabela (FK), entao so
            // grava quando ha zona real ou a deteccao veio de uma camera.
            const salvar = cfgCamera.saveViolations ?? config.saveViolations;
            const zonaReal = zonaAvaliada?.id;
            if (salvar && userId && zoneConfig?.cameraId) {
              const { data: gravada } = await supabase
                .from('ppe_violations')
                .insert({
                  zone_id: zonaReal ?? null,
                  camera_id: zoneConfig.cameraId,
                  missing_items: missingItems,
                  confidence:
                    confiancaViolacao ??
                    Number(cfgCamera.confidenceThreshold ?? config.confidenceThreshold),
                  acknowledged: false,
                  metadata: { tracking_id: trackingId, origin: 'browser' },
                })
                .select('id')
                .maybeSingle();
              if (gravada?.id) {
                setViolations((prev) =>
                  prev.map((v) => (v.id === violation.id ? { ...v, id: gravada.id } : v))
                );
              }
            }
          }
        }

        setDetections(results);
        setStats((prev) => {
          const n = { ...prev };
          n.totalDetections += results.length;
          n.compliantCount += results.filter((r) => r.isCompliant).length;
          n.violationCount += results.filter(
            (r) => !r.isCompliant && r.missingItems.length > 0
          ).length;
          n.complianceRate =
            n.totalDetections > 0 ? (n.compliantCount / n.totalDetections) * 100 : 100;
          return n;
        });
        return results;
      } catch (err) {
        onError?.(err instanceof Error ? err : new Error(String(err)));
        return [];
      }
    },
    [
      config,
      mlReady,
      carregarConfigDaCamera,
      carregarZonasDaCamera,
      userId,
      detectObjects,
      detectPersons,
      detectWithVisionAI,
      detectWithLocalML,
      onViolation,
      onCompliance,
      onError,
    ]
  );

  const startContinuousDetection = useCallback(
    (video: HTMLVideoElement, zoneConfig?: PPEZone) => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setIsDetecting(true);
      // O intervalo tambem vem de `ppe_configs` (por camera); enquanto le, usa o global.
      const iniciar = (intervalo: number) => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        intervalRef.current = setInterval(() => {
          detectPPE(video, zoneConfig);
        }, intervalo);
        detectPPE(video, zoneConfig);
      };
      iniciar(config.detectionInterval);
      if (zoneConfig?.cameraId) {
        void carregarConfigDaCamera(zoneConfig.cameraId).then((cfg) => {
          if (
            cfg.enabled &&
            cfg.detectionInterval &&
            cfg.detectionInterval !== config.detectionInterval
          )
            iniciar(cfg.detectionInterval);
        });
      }
    },
    [detectPPE, carregarConfigDaCamera, config.detectionInterval]
  );

  /**
   * Inicia a detecção contínua na câmera sem exigir um `<video>` de quem chama.
   *
   * Quem não tem o elemento (ex.: `PPEPage`, que só tem o stream HLS) passa o
   * `streamUrl`: a primeira imagem do HLS é decodificada num `<video>` oculto e
   * entra no mesmo `startContinuousDetection` já usado pelo player.
   */
  const startDetectionOnCamera = useCallback(
    async (cameraId: string, streamUrl: string, zoneConfig?: PPEZone) => {
      const cameraDeteccao = { ...(zoneConfig ?? {}), cameraId } as PPEZone;
      const v = document.createElement('video');
      v.crossOrigin = 'anonymous';
      v.muted = true;
      v.playsInline = true;
      v.src = streamUrl;
      await new Promise<void>((resolve, reject) => {
        const prazo = setTimeout(() => reject(new Error('stream_timeout')), 15_000);
        v.addEventListener(
          'loadeddata',
          () => {
            clearTimeout(prazo);
            resolve();
          },
          { once: true }
        );
        v.addEventListener(
          'error',
          () => {
            clearTimeout(prazo);
            reject(new Error('stream_indisponivel'));
          },
          { once: true }
        );
      });
      await v.play().catch(() => undefined);
      startContinuousDetection(v, cameraDeteccao);
    },
    [startContinuousDetection]
  );

  const stopContinuousDetection = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsDetecting(false);
  }, []);

  // Zones CRUD (Supabase)
  const loadZones = useCallback(async () => {
    zonasPorCamera.current.clear();
    if (!userId) {
      setZones([]);
      return;
    }
    const { data, error } = await supabase
      .from('ppe_zones')
      .select(
        'id, name, camera_id, required_ppe, alert_on_violation, grace_period_seconds, polygon, created_at'
      )
      .order('name');
    if (error) {
      toast.error('Falha ao carregar zonas PPE', { description: error.message });
      setZones([]);
      return;
    }
    setZones(
      (data ?? []).map((r) => ({
        id: r.id,
        name: r.name,
        cameraId: r.camera_id ?? '',
        requiredPPE: (r.required_ppe ?? []) as PPEType[],
        alertEnabled: r.alert_on_violation ?? true,
        gracePeriodSeconds: r.grace_period_seconds ?? 5,
        polygon: (r.polygon as { x: number; y: number }[] | null) ?? undefined,
        // Fallback para epoch (nÃ£o "agora"): created_at ausente Ã© dado
        // corrompido, e "agora" mascararia isso fazendo a zona parecer
        // recÃ©m-criada na UI.
        createdAt: new Date(r.created_at ?? 0),
      }))
    );
  }, [userId]);
  const createZone = useCallback(
    async (zone: Omit<PPEZone, 'id' | 'createdAt'>) => {
      if (!userId) {
        toast.error('SessÃ£o expirada');
        return '';
      }
      const { data, error } = await supabase
        .from('ppe_zones')
        .insert({
          name: zone.name,
          camera_id: zone.cameraId,
          required_ppe: zone.requiredPPE,
          alert_on_violation: zone.alertEnabled,
          grace_period_seconds: zone.gracePeriodSeconds,
          polygon: zone.polygon ?? null,
          active: true,
          user_id: userId,
        })
        .select('id')
        .single();
      if (error) {
        toast.error('Falha ao criar zona', { description: error.message });
        return '';
      }
      const newZone: PPEZone = { id: data.id, ...zone, createdAt: new Date() };
      setZones((prev) => [newZone, ...prev]);
      toast.success('Zona PPE criada');
      return newZone.id;
    },
    [userId]
  );
  const updateZone = useCallback(async (id: string, updates: Partial<PPEZone>) => {
    const patch: TablesUpdate<'ppe_zones'> = {};
    if (updates.name !== undefined) patch.name = updates.name;
    if (updates.cameraId !== undefined) patch.camera_id = updates.cameraId;
    if (updates.requiredPPE !== undefined) patch.required_ppe = updates.requiredPPE;
    if (updates.alertEnabled !== undefined) patch.alert_on_violation = updates.alertEnabled;
    if (updates.gracePeriodSeconds !== undefined)
      patch.grace_period_seconds = updates.gracePeriodSeconds;
    if (updates.polygon !== undefined) patch.polygon = updates.polygon;
    patch.updated_at = new Date().toISOString();
    const { error } = await supabase.from('ppe_zones').update(patch).eq('id', id);
    if (error) {
      toast.error('Falha ao atualizar zona', { description: error.message });
      return;
    }
    setZones((prev) => prev.map((z) => (z.id === id ? { ...z, ...updates } : z)));
    toast.success('Zona atualizada');
  }, []);
  const deleteZone = useCallback(async (id: string) => {
    const { error } = await supabase.from('ppe_zones').delete().eq('id', id);
    if (error) {
      toast.error('Falha ao remover zona', { description: error.message });
      return;
    }
    setZones((prev) => prev.filter((z) => z.id !== id));
    toast.success('Zona removida');
  }, []);

  // Violations (Supabase)
  const loadViolations = useCallback(
    async (_limit = 100) => {
      if (!userId) {
        setViolations([]);
        return;
      }
      const { data, error } = await supabase
        .from('ppe_violations')
        .select(
          // Juncao opcional: com !inner, violacao sem zona (ou com zona removida da
          // FK) desaparecia do historico -- o operador nao via a propria ocorrencia.
          'id, zone_id, camera_id, missing_items, acknowledged, metadata, created_at, ppe_zones(name)'
        )
        .order('created_at', { ascending: false })
        .limit(_limit);
      if (error) {
        toast.error('Falha ao carregar violaÃ§Ãµes', { description: error.message });
        setViolations([]);
        return;
      }
      type Row = {
        id: string;
        zone_id: string;
        camera_id: string;
        missing_items: string[];
        acknowledged: boolean;
        metadata: { tracking_id?: string } | null;
        created_at: string;
        ppe_zones: { name: string } | { name: string }[] | null;
      };
      setViolations(
        (data ?? []).map((r) => {
          const row = r as unknown as Row;
          const meta = (row.metadata ?? {}) as { tracking_id?: string };
          const zn = Array.isArray(row.ppe_zones) ? row.ppe_zones[0]?.name : row.ppe_zones?.name;
          return {
            id: row.id,
            personId: meta.tracking_id ?? '',
            zoneId: row.zone_id,
            zoneName: zn ?? 'Sem zona',
            cameraId: row.camera_id,
            missingItems: (row.missing_items ?? []) as PPEType[],
            timestamp: new Date(row.created_at),
            acknowledged: row.acknowledged ?? false,
          };
        })
      );
    },
    [userId]
  );
  const acknowledgeViolation = useCallback(async (id: string) => {
    const { error } = await supabase
      .from('ppe_violations')
      .update({ acknowledged: true, acknowledged_at: new Date().toISOString() })
      .eq('id', id);
    if (error) {
      toast.error('Falha ao confirmar violaÃ§Ã£o', { description: error.message });
      return;
    }
    setViolations((prev) => prev.map((v) => (v.id === id ? { ...v, acknowledged: true } : v)));
  }, []);

  // Recalcula stats.violationCount sempre que violations mudar
  useEffect(() => {
    setStats((prev) => ({
      ...prev,
      violationCount: violations.length,
      totalDetections: violations.length,
    }));
  }, [violations]);

  const updateConfig = useCallback((updates: Partial<PPEConfig>) => {
    setConfig((prev) => ({ ...prev, ...updates }));
  }, []);

  useEffect(() => {
    loadZones();
    loadViolations();
  }, [loadZones, loadViolations]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return {
    isDetecting,
    detections,
    zones,
    violations,
    stats,
    config,
    ppeTypes: PPE_TYPES,
    detectPPE,
    startContinuousDetection,
    startDetectionOnCamera,
    stopContinuousDetection,
    loadZones,
    createZone,
    updateZone,
    deleteZone,
    loadViolations,
    acknowledgeViolation,
    updateConfig,
    /** Erro de carregamento do modelo de ML (null quando ok). */
    modelError: mlError,
  };
}

export default usePPEDetection;
