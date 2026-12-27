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

const LS_KEY = 'telegram-config';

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

  /**
   * A config vive em `notification_configs` (linha `Telegram`, channels com
   * 'telegram') e não mais só no localStorage: o token sumia ao trocar de
   * máquina e nenhuma rotina do servidor tinha como enviar. O localStorage fica
   * apenas como espelho de leitura para abrir a tela já preenchida.
   */
  useEffect(() => {
    const saved = localStorage.getItem(LS_KEY);
    if (saved) {
      try {
        setConfig(JSON.parse(saved));
      } catch {
        /* config corrompida no localStorage; mantém valores padrão */
      }
    }
  }, []);

  useEffect(() => {
    let cancelado = false;
    void (async () => {
      const { data: sessao } = await supabase.auth.getUser();
      const userId = sessao.user?.id;
      if (!userId) return;
      const { data } = await supabase
        .from('notification_configs')
        .select('enabled, severity_filter')
        .eq('user_id', userId)
        .contains('channels', ['telegram'])
        .maybeSingle();
      if (cancelado || !data) return;
      const { data: segredo } = await supabase.functions.invoke('telegram-config', {
        method: 'GET',
      });
      if (cancelado) return;
      const remoto = segredo as { chatId?: string; sendPhotos?: boolean } | null;
      setConfig((atual) => {
        const aplicado: TelegramConfig = {
          ...atual,
          enabled: data.enabled ?? atual.enabled,
          chatId: remoto?.chatId ?? atual.chatId,
          sendPhotos: remoto?.sendPhotos ?? atual.sendPhotos,
          alertTypes: data.severity_filter?.length ? data.severity_filter : atual.alertTypes,
        };
        onConfigChange?.(aplicado);
        return aplicado;
      });
    })();
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveConfig = async () => {
    localStorage.setItem(LS_KEY, JSON.stringify(config));
    onConfigChange?.(config);

    const { data: sessao } = await supabase.auth.getUser();
    const userId = sessao.user?.id;
    if (!userId) {
      toast.error('Sessão expirada: entre novamente para salvar no servidor');
      return;
    }

    const { data, error } = await supabase.functions.invoke('telegram-config', {
      method: 'POST',
      body: {
        enabled: config.enabled,
        botToken: config.botToken,
        chatId: config.chatId,
        sendPhotos: config.sendPhotos,
        alertTypes: config.alertTypes,
      },
    });
    if (error || (data as { ok?: boolean } | null)?.ok !== true) {
      toast.error('Salvo só neste navegador: o servidor não confirmou a gravação da configuração');
      return;
    }
    toast.success('Configuração do Telegram salva no servidor');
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
   * O navegador NAO chama api.telegram.org: o CSP de produção não permite esse
   * host e o token do bot nunca deve sair daqui. A edge `telegram-bot` recebe
   * `{ botToken }`, registra o webhook por conta própria e devolve o resultado.
   */
  const registerWebhook = async () => {
    const botId = config.botToken.split(':')[0];
    if (!/^\d{6,}$/.test(botId ?? '')) {
      toast.error('Token do Bot inválido (formato esperado: 123456:ABC...)');
      return;
    }
    setTesting(true);
    try {
      // A edge só consegue registrar quando o token do projeto é o mesmo bot.
      const { data: info } = await supabase.functions.invoke(`telegram-bot/${botId}`, {
        method: 'GET',
      });
      const ativoNoServidor = (info as { ativo?: boolean } | null)?.ativo === true;
      if (!ativoNoServidor) {
        toast.error(
          'Falta cadastrar o token deste bot no servidor (TELEGRAM_BOT_TOKEN). ' +
            'Peça isso ao administrador: os comandos só respondem com o secret.'
        );
        setTestResult('error');
        return;
      }
      const { data, error } = await supabase.functions.invoke(
        `telegram-bot/${botId}?acao=registrar-webhook`,
        { body: { botToken: config.botToken } }
      );
      if (error) throw error;
      const resposta = data as { ok?: boolean; error?: string } | null;
      if (!resposta?.ok) throw new Error(resposta?.error ?? 'Falha ao registrar o webhook');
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
