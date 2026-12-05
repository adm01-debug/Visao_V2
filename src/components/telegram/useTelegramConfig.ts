/**
 * VISÃO - Telegram Config Hook
 */
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface TelegramConfig {
  enabled: boolean;
  botToken: string;
  chatId: string;
  sendPhotos: boolean;
  alertTypes: string[];
}

export function useTelegramConfig(onConfigChange?: (config: TelegramConfig) => void) {
  const [config, setConfig] = useState<TelegramConfig>({
    enabled: false,
    botToken: '',
    chatId: '',
    sendPhotos: true,
    alertTypes: ['blacklist', 'critical', 'high'],
  });
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('telegram-config');
    if (saved) {
      try {
        setConfig(JSON.parse(saved));
      } catch {
        /* config corrompida no localStorage; mantém valores padrão */
      }
    }
  }, []);

  const saveConfig = () => {
    localStorage.setItem('telegram-config', JSON.stringify(config));
    onConfigChange?.(config);
    toast.success('Configuração do Telegram salva');
  };

  const testConnection = async () => {
    if (!config.botToken || !config.chatId) {
      toast.error('Preencha o Token do Bot e o Chat ID');
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const { data, error } = await supabase.functions.invoke('send-telegram', {
        body: {
          botToken: config.botToken,
          chatId: config.chatId,
          message: `🔔 <b>Teste de Conexão - VISÃO</b>\n\n✅ Sua configuração do Telegram está funcionando corretamente!\n\n📅 Data: ${new Date().toLocaleString('pt-BR')}`,
        },
      });

      if (error) throw error;
      if (data?.success) {
        setTestResult('success');
        toast.success('Mensagem de teste enviada com sucesso!');
      } else {
        throw new Error(data?.error || 'Failed to send message');
      }
    } catch {
      setTestResult('error');
      toast.error('Erro ao enviar mensagem. Verifique suas credenciais.');
    } finally {
      setTesting(false);
    }
  };

  /**
   * Registra o webhook do bot (/start, /status, /cameras, /alerts).
   *
   * A URL leva só o identificador numérico do bot (não é segredo); a edge
   * resolve o token por `TELEGRAM_BOT_TOKEN` e só responde ao chat do dono
   * (`TELEGRAM_CHAT_ID`) — sem isso o bot entregaria contagem de câmeras e
   * alertas a qualquer pessoa que o encontrasse no Telegram.
   */
  const registerWebhook = async () => {
    const botId = config.botToken.split(':')[0];
    if (!/^\d{6,}$/.test(botId ?? '')) {
      toast.error('Token do Bot inválido (formato esperado: 123456:ABC...)');
      return;
    }
    setTesting(true);
    try {
      const { data, error } = await supabase.functions.invoke(`telegram-bot/${botId}`, {
        method: 'GET',
      });
      if (error) throw error;
      const webhookUrl = (data as { webhookUrl?: string } | null)?.webhookUrl;
      if (!webhookUrl) throw new Error('URL de webhook não retornada');

      const r = await fetch(`https://api.telegram.org/bot${config.botToken}/setWebhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: webhookUrl }),
      });
      const resultado = (await r.json()) as { ok?: boolean; description?: string };
      if (!resultado.ok) throw new Error(resultado.description ?? 'setWebhook falhou');
      toast.success('Comandos ativados: /start /status /cameras /alerts');
      setTestResult('success');
    } catch (err) {
      setTestResult('error');
      toast.error(
        err instanceof Error ? err.message : 'Não foi possível registrar o webhook do bot'
      );
    } finally {
      setTesting(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado!');
  };

  return {
    config,
    setConfig,
    testing,
    testResult,
    saveConfig,
    testConnection,
    registerWebhook,
    copyToClipboard,
  };
}
