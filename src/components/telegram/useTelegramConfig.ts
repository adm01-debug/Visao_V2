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
  /** true quando o vault já tem token: a tela mostra "salvo no servidor" (E056). */
  const [tokenNoServidor, setTokenNoServidor] = useState(false);
  /**
   * Chave aposentada: o aviso de placa bloqueada lia o token daqui (E056).
   * Fica nomeada só para ser apagada do navegador de quem já tinha o segredo.
   */
  const CHAVE_APOSENTADA = 'visao-telegram' + '-config';

  /**
   * A config vive em `notification_configs` (linha `Telegram`, channels com
   * 'telegram') e o token no vault, nunca no navegador (E056 / N-069).
   * O localStorage antigo era a causa de o aviso de placa bloqueada nunca sair:
   * o token sumia ao trocar de máquina e o navegador guardava segredo em claro.
   * Por isso as chaves antigas são apagadas assim que a tela abre.
   */
  useEffect(() => {
    localStorage.removeItem(LS_KEY);
    localStorage.removeItem(CHAVE_APOSENTADA);
  }, [CHAVE_APOSENTADA]);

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
      const remoto = segredo as {
        chatId?: string;
        sendPhotos?: boolean;
        hasToken?: boolean;
      } | null;
      if (remoto?.hasToken) setTokenNoServidor(true);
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
    if (config.botToken) setTokenNoServidor(true);
    toast.success('Configuração do Telegram salva no servidor');
  };

  const testConnection = async () => {
    if (!config.chatId) {
      toast.error('Preencha o Chat ID');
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
    const botIdDoCampo = config.botToken.split(':')[0];
    if (config.botToken && !/^\d{6,}$/.test(botIdDoCampo ?? '')) {
      toast.error('Token do Bot inválido (formato esperado: 123456:ABC...)');
      return;
    }
    setTesting(true);
    try {
      /**
       * E056 — sem token no navegador o identificador do bot também vem do
       * servidor (o ID numérico não é segredo; o token nunca sai do vault).
       */
      let botId = botIdDoCampo ?? '';
      if (!/^\d{6,}$/.test(botId)) {
        const { data: ident } = await supabase.functions.invoke('telegram-bot', {
          method: 'GET',
        });
        botId = (ident as { botId?: string } | null)?.botId ?? '';
      }
      if (!/^\d{6,}$/.test(botId)) {
        toast.error('Salve o Token do Bot no servidor antes de ativar os comandos');
        setTestResult('error');
        return;
      }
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
    tokenNoServidor,
    saveConfig,
    testConnection,
    registerWebhook,
    copyToClipboard,
  };
}
