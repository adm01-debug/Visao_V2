/**
 * VISÃO - Automation Rules Constants
 */
import { Shield, AlertTriangle, Settings2, Camera, Zap } from 'lucide-react';

export const CATEGORIES = [
  { value: 'security', label: 'Segurança', icon: Shield },
  { value: 'safety', label: 'Segurança do Trabalho', icon: AlertTriangle },
  { value: 'operations', label: 'Operações', icon: Settings2 },
  { value: 'access', label: 'Controle de Acesso', icon: Camera },
  { value: 'analytics', label: 'Analytics', icon: Zap },
];

export const SEVERITIES = [
  { value: 'low', label: 'Baixa', color: 'bg-primary' },
  { value: 'medium', label: 'Média', color: 'bg-warning' },
  { value: 'high', label: 'Alta', color: 'bg-warning' },
  { value: 'critical', label: 'Crítica', color: 'bg-destructive' },
];

export const CONDITION_TYPES = [
  { value: 'people_count', label: 'Contagem de Pessoas' },
  { value: 'no_ppe', label: 'Ausência de EPI' },
  { value: 'restricted_area', label: 'Área Restrita' },
  { value: 'face_recognition', label: 'Reconhecimento Facial' },
  { value: 'vehicle_detection', label: 'Detecção de Veículo' },
  { value: 'loitering', label: 'Permanência Prolongada' },
  { value: 'crowd_density', label: 'Densidade de Multidão' },
  { value: 'motion_detection', label: 'Detecção de Movimento' },
  { value: 'object_left', label: 'Objeto Abandonado' },
  { value: 'perimeter_breach', label: 'Violação de Perímetro' },
  { value: 'absence_detection', label: 'Detecção de Ausência' },
  { value: 'agglomeration_detection', label: 'Detecção de Aglomeração' },
  { value: 'anomaly_position', label: 'Anomalia: Posição Irregular' },
  { value: 'anomaly_speed', label: 'Anomalia: Velocidade Irregular' },
  { value: 'anomaly_displacement', label: 'Anomalia: Deslocamento Suspeito' },
  { value: 'scene_change', label: 'Mudança de Cena' },
  { value: 'recurrent_vehicle', label: 'Veículo Recorrente' },
  { value: 'people_count', label: 'Contagem de Pessoas' },
  { value: 'no_ppe', label: 'Ausência de EPI' },
  { value: 'camera_offline', label: 'Câmera Offline' },
  { value: 'camera_online', label: 'Câmera Online' },
  { value: 'device_connectivity', label: 'Conectividade do Dispositivo' },
];

/**
 * Ações que o motor realmente executa (supabase/functions/process-automation-rules).
 * `record` saiu da lista: gravação exige o navegador (MediaRecorder); a ação era
 * registrada sem gerar gravação. `dispatch` saiu: não existe destino de equipe
 * de segurança configurado. Regras antigas que ainda as citam são recusadas com
 * motivo registrado em `rule_action_log`.
 */
export const ACTIONS = [
  {
    value: 'alert',
    label: 'Registrar no Alerta',
    description: 'Anota a regra no alerta que a disparou (não cria alerta duplicado)',
  },
  {
    value: 'notify',
    label: 'Enviar Notificação',
    description: 'Notifica via e-mail, WhatsApp ou webhook configurados',
  },
  {
    value: 'lockdown',
    label: 'Destacar Câmera',
    description: 'Marca a câmera do evento como alerta',
  },
  { value: 'arm', label: 'Armar Câmera', description: 'Arma a câmera do evento' },
  { value: 'disarm', label: 'Desarmar Câmera', description: 'Desarma a câmera do evento' },
  {
    value: 'panic',
    label: 'Alerta de Pânico',
    description: 'Cria um alerta crítico de pânico para a câmera do evento',
  },
  {
    value: 'trigger_output',
    label: 'Acionar Saída',
    description: 'Pulsa a saída de alarme habilitada na câmera',
  },
];

export const DAYS_OF_WEEK = [
  { value: 0, label: 'Dom' },
  { value: 1, label: 'Seg' },
  { value: 2, label: 'Ter' },
  { value: 3, label: 'Qua' },
  { value: 4, label: 'Qui' },
  { value: 5, label: 'Sex' },
  { value: 6, label: 'Sáb' },
];

export interface RuleFormData {
  name: string;
  description: string;
  category: string;
  severity: string;
  conditions: Array<{ type: string; operator: string; value: string }>;
  actions: string[];
  cameras: string[];
  zone_id: string | null;
  schedule: {
    enabled: boolean;
    days: number[];
    start_time: string;
    end_time: string;
  };
  is_active: boolean;
}

export const defaultFormData: RuleFormData = {
  name: '',
  description: '',
  category: 'security',
  severity: 'medium',
  conditions: [],
  actions: ['alert'],
  cameras: [],
  zone_id: null,
  schedule: {
    enabled: false,
    days: [1, 2, 3, 4, 5],
    start_time: '08:00',
    end_time: '18:00',
  },
  is_active: true,
};
