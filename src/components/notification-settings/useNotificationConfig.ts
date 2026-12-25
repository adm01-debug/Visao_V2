import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { NotificationConfig } from './types';
import { logger } from '@/lib/logger';

type TestResult = { success: boolean; error?: string };

/**
 * Traduz o motivo técnico devolvido pela edge `send-alert-notification` para o que o
 * operador precisa fazer. Os textos abaixo são os que a edge emite em
 * `supabase/functions/send-alert-notification/index.ts`.
 */
export function describeTestFailure(failure: unknown): string {
  const raw =
    failure instanceof Error
      ? failure.message
      : typeof failure === 'string'
        ? failure
        : ((failure as TestResult | undefined)?.error ?? '');

  if (!raw) return 'o canal não confirmou a entrega';

  const motivo = raw.toLowerCase();
  if (motivo.includes('no api key or recipients')) {
    return 'sem destinatário configurado ou sem chave do provedor de e-mail';
  }
  if (motivo.includes('no telegram bot token')) {
    return 'bot do Telegram ou chat de destino não configurado';
  }
  if (motivo.includes('no api configuration')) {
    return 'API do WhatsApp não configurada ou sem destinatário';
  }
  if (motivo.includes('no webhook urls configured')) {
    return 'nenhuma URL de webhook configurada';
  }
  if (motivo.includes('failed to fetch') || motivo.includes('networkerror')) {
    return 'a URL recusou a conexão';
  }
  if (motivo.includes('test_mode_active')) {
    return 'modo de teste ativo: a edge suprimiu o envio de propósito';
  }
  return raw;
}

export function useNotificationConfig() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<NotificationConfig | null>(null);

  const loadConfig = useCallback(async () => {
    if (!user) return;
    try {
      const { data: rows, error } = await supabase
        .from('notification_configs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true })
        .limit(1);

      if (error) throw error;
      const data = rows?.[0] ?? null;

      if (data) {
        setConfig(data);
      } else {
        const defaultConfig = {
          user_id: user.id,
          name: 'Configuração Principal',
          enabled: true,
          channels: ['push'],
          email_recipients: [] as string[],
          phone_recipients: [] as string[],
          webhook_urls: [] as string[],
          severity_filter: ['high', 'critical'],
          schedule_enabled: false,
          schedule_start_time: '08:00',
          schedule_end_time: '22:00',
          schedule_days: [1, 2, 3, 4, 5],
          cooldown_minutes: 5,
        };

        const { data: newConfig, error: insertError } = await supabase
          .from('notification_configs')
          .insert(defaultConfig)
          .select()
          .single();

        if (insertError) {
          logger.error('[notifications] insert error', insertError);
          throw insertError;
        }
        setConfig(newConfig);
      }
    } catch (err) {
      logger.error('[notifications] load error', err);
      toast.error(err instanceof Error ? err.message : 'Erro ao carregar configurações');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const saveConfig = async () => {
    if (!config || !user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('notification_configs')
        .update({
          name: config.name,
          enabled: config.enabled,
          channels: config.channels,
          email_recipients: config.email_recipients,
          phone_recipients: config.phone_recipients,
          webhook_urls: config.webhook_urls,
          severity_filter: config.severity_filter,
          schedule_enabled: config.schedule_enabled,
          schedule_start_time: config.schedule_start_time,
          schedule_end_time: config.schedule_end_time,
          schedule_days: config.schedule_days,
          cooldown_minutes: config.cooldown_minutes,
        })
        .eq('id', config.id);

      if (error) throw error;
      toast.success('Configurações salvas com sucesso');
    } catch {
      toast.error('Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
  };

  const updateConfig = (partial: Partial<NotificationConfig>) => {
    if (!config) return;
    setConfig({ ...config, ...partial });
  };

  const toggleChannel = (channel: string) => {
    if (!config) return;
    const channels = config.channels.includes(channel)
      ? config.channels.filter((c) => c !== channel)
      : [...config.channels, channel];
    setConfig({ ...config, channels });
  };

  const toggleSeverity = (severity: string) => {
    if (!config) return;
    const severities = config.severity_filter.includes(severity)
      ? config.severity_filter.filter((s) => s !== severity)
      : [...config.severity_filter, severity];
    setConfig({ ...config, severity_filter: severities });
  };

  const toggleDay = (day: number) => {
    if (!config) return;
    const days = config.schedule_days ?? [];
    const newDays = days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort();
    setConfig({ ...config, schedule_days: newDays });
  };

  const testNotification = async (channel: string) => {
    toast.info(`Testando notificação via ${channel}...`);
    try {
      // N-053: a edge le recipients.{emails,phones,webhookUrls} (sendAlertNotificationSchema).
      // Mandar emailRecipients/phoneRecipients soltos fazia o canal falhar com
      // "No API key or recipients" e a tela dizer "enviada" mesmo assim.
      const { data, error } = await supabase.functions.invoke('send-alert-notification', {
        body: {
          alertId: 'test-' + Date.now(),
          type: 'security',
          severity: 'high',
          message: 'Esta é uma notificação de teste do sistema de vigilância.',
          cameraName: 'Câmera de Teste',
          timestamp: new Date().toISOString(),
          channels: [channel],
          recipients: {
            emails: config?.email_recipients ?? [],
            phones: config?.phone_recipients ?? [],
            webhookUrls: config?.webhook_urls ?? [],
          },
        },
      });
      if (error) throw error;

      // A edge responde 200 mesmo quando o canal falhou: o veredito está em data.success.
      const result = (data as { success?: boolean; results?: Record<string, TestResult> } | null)
        ?.results?.[channel];
      if (result?.success) {
        toast.success(`Notificação de teste entregue via ${channel}`);
      } else {
        toast.error(`Teste de ${channel} falhou: ${describeTestFailure(result)}`);
      }
    } catch (error) {
      toast.error(`Erro ao testar notificação via ${channel}: ${describeTestFailure(error)}`);
    }
  };

  return {
    config,
    loading,
    saving,
    saveConfig,
    updateConfig,
    toggleChannel,
    toggleSeverity,
    toggleDay,
    testNotification,
  };
}
