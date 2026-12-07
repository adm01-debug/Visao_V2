/**
 * VISÃO — ciclo de vida da assinatura Web Push (N-051).
 *
 * Fluxo: lê a chave pública VAPID de `push_vapid_config` → pede permissão →
 * `pushManager.subscribe` → grava em `push_subscriptions`. Desativar apaga a
 * assinatura do servidor e do navegador. Nunca lança: devolve estado.
 */
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  base64UrlParaBytes,
  chaveVapidValida,
  extrairAssinatura,
  descreverErroAssinatura,
  type AssinaturaPush,
} from '@/lib/webPush';

export type EstadoPush = 'indisponivel' | 'nao_configurado' | 'desativado' | 'ativo' | 'negado';

export interface UseWebPushReturn {
  estado: EstadoPush;
  inscrito: boolean;
  ocupado: boolean;
  erro: string | null;
  ativar: () => Promise<boolean>;
  desativar: () => Promise<void>;
  recarregar: () => Promise<void>;
}

const MENSAGEM_SEM_SUPORTE =
  typeof navigator !== 'undefined' &&
  'serviceWorker' in navigator &&
  typeof window !== 'undefined' &&
  'PushManager' in window;

async function lerChavePublica(): Promise<string | null> {
  const { data, error } = await supabase
    .from('push_vapid_config')
    .select('public_key')
    .maybeSingle();
  if (error || !data) return null;
  const chave = (data as { public_key?: string }).public_key;
  return chaveVapidValida(chave) ? (chave as string) : null;
}

async function registrarServiceWorker(): Promise<ServiceWorkerRegistration> {
  const existente = await navigator.serviceWorker.getRegistration('/');
  if (existente) return existente;
  return navigator.serviceWorker.register('/sw.js', { scope: '/' });
}

async function lerAssinaturaAtual(): Promise<AssinaturaPush | null> {
  const registro = await navigator.serviceWorker.getRegistration('/');
  if (!registro) return null;
  return extrairAssinatura(await registro.pushManager.getSubscription());
}

async function lerInscritos(): Promise<boolean> {
  const { data, error } = await supabase.from('push_subscriptions').select('id').limit(1);
  return !error && !!data && data.length > 0;
}

export function useWebPush(): UseWebPushReturn {
  const [estado, setEstado] = useState<EstadoPush>(
    MENSAGEM_SEM_SUPORTE ? 'desativado' : 'indisponivel'
  );
  const [inscrito, setInscrito] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const recarregar = useCallback(async () => {
    if (!MENSAGEM_SEM_SUPORTE) {
      setEstado('indisponivel');
      return;
    }
    if (typeof Notification !== 'undefined' && Notification.permission === 'denied') {
      setEstado('negado');
      return;
    }
    const chave = await lerChavePublica();
    if (!chave) {
      setEstado('nao_configurado');
      setInscrito(false);
      return;
    }
    const assinatura = await lerAssinaturaAtual();
    const noServidor = assinatura ? await lerInscritos() : false;
    setInscrito(!!assinatura && noServidor);
    setEstado(assinatura && noServidor ? 'ativo' : 'desativado');
  }, []);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  const ativar = useCallback(async (): Promise<boolean> => {
    if (!MENSAGEM_SEM_SUPORTE) {
      setErro('Este navegador não suporta notificações push.');
      return false;
    }
    setOcupado(true);
    setErro(null);
    try {
      const chave = await lerChavePublica();
      if (!chave) {
        setEstado('nao_configurado');
        setErro('O servidor ainda não tem as chaves de push configuradas.');
        return false;
      }

      const permissao = await Notification.requestPermission();
      if (permissao !== 'granted') {
        setEstado('negado');
        setErro('Permissão negada. Habilite as notificações nas configurações do navegador.');
        return false;
      }

      const registro = await registrarServiceWorker();
      await navigator.serviceWorker.ready;
      const existente = await registro.pushManager.getSubscription();
      const assinatura = existente
        ? extrairAssinatura(existente)
        : extrairAssinatura(
            await registro.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: base64UrlParaBytes(chave) as BufferSource,
            })
          );

      if (!assinatura) {
        setErro('O navegador devolveu uma assinatura incompleta.');
        return false;
      }

      const { data: usuario } = await supabase.auth.getUser();
      const userId = usuario.user?.id;
      if (!userId) {
        setErro('Entre na sua conta para receber notificações no celular ou no computador.');
        return false;
      }

      const { error } = await supabase.from('push_subscriptions').upsert(
        {
          user_id: userId,
          endpoint: assinatura.endpoint,
          p256dh: assinatura.keys.p256dh,
          auth: assinatura.keys.auth,
          user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
          atualizado_em: new Date().toISOString(),
          falhas_consecutivas: 0,
          ultimo_erro: null,
        },
        { onConflict: 'endpoint' }
      );
      if (error) {
        setErro(`Não foi possível salvar a assinatura: ${error.message}`);
        return false;
      }

      setInscrito(true);
      setEstado('ativo');
      return true;
    } catch (e) {
      setErro(descreverErroAssinatura(e));
      return false;
    } finally {
      setOcupado(false);
    }
  }, []);

  const desativar = useCallback(async () => {
    setOcupado(true);
    setErro(null);
    try {
      if (MENSAGEM_SEM_SUPORTE) {
        const registro = await navigator.serviceWorker.getRegistration('/');
        const assinatura = registro ? await registro.pushManager.getSubscription() : null;
        const endpoint = assinatura?.endpoint;
        if (endpoint) {
          await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint);
          await assinatura?.unsubscribe();
        } else {
          await supabase.from('push_subscriptions').delete().not('id', 'is', null);
        }
      }
    } catch (e) {
      setErro(descreverErroAssinatura(e));
    } finally {
      setInscrito(false);
      setEstado((atual) =>
        atual === 'indisponivel' || atual === 'nao_configurado' ? atual : 'desativado'
      );
      setOcupado(false);
    }
  }, []);

  return { estado, inscrito, ocupado, erro, ativar, desativar, recarregar };
}

export default useWebPush;
