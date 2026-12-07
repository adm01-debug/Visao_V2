import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface UsuarioOnline {
  userId: string;
  email: string | null;
  fullName: string | null;
  onlineAt: string;
}

interface MetadadosPresence {
  user_id?: string;
  email?: string | null;
  full_name?: string | null;
  online_at?: string;
}

const CANAL = 'visao-presence';
// Dois usuários com sessões abertas (duas abas, dois navegadores) contam uma vez.
export const PRESENCE_CHANNEL = CANAL;

let sequenciaCanal = 0;

/**
 * Usuários online agora, via Presence do Supabase Realtime (N-191).
 *
 * O canal é único (`visao-presence`) para que todo cliente veja a mesma sala;
 * o sufixo da sequência evita reaproveitar um canal já inscrito quando o React
 * remonta o efeito (o `supabase.channel()` devolve o mesmo objeto em duplicata).
 */
export function usePresence(userId?: string | null) {
  const [usuarios, setUsuarios] = useState<UsuarioOnline[]>([]);
  const [conectado, setConectado] = useState(false);
  const dadosUsuario = useRef<{ email: string | null; fullName: string | null }>({
    email: null,
    fullName: null,
  });

  useEffect(() => {
    if (!userId) {
      setUsuarios([]);
      setConectado(false);
      return;
    }

    let cancelado = false;
    const canal = supabase.channel(`${CANAL}-${++sequenciaCanal}`, {
      config: { presence: { key: userId } },
    });

    const lerPresence = () => {
      if (cancelado) return;
      const estado = canal.presenceState<MetadadosPresence>();
      const porUsuario = new Map<string, UsuarioOnline>();

      Object.entries(estado).forEach(([chave, presencas]) => {
        presencas.forEach((p) => {
          const id = p.user_id ?? chave;
          const previo = porUsuario.get(id);
          const onlineAt = p.online_at ?? '';
          // Uma pessoa pode ter várias abas: mantém a sessão mais antiga.
          if (!previo || onlineAt < previo.onlineAt) {
            porUsuario.set(id, {
              userId: id,
              email: p.email ?? null,
              fullName: p.full_name ?? null,
              onlineAt,
            });
          }
        });
      });

      setUsuarios(
        Array.from(porUsuario.values()).sort((a, b) => (a.onlineAt < b.onlineAt ? -1 : 1))
      );
    };

    canal
      .on('presence', { event: 'sync' }, lerPresence)
      .on('presence', { event: 'join' }, lerPresence)
      .on('presence', { event: 'leave' }, lerPresence)
      .subscribe((status) => {
        if (cancelado) return;
        const ok = status === 'SUBSCRIBED';
        setConectado(ok);
        if (!ok) return;
        void canal.track({
          user_id: userId,
          email: dadosUsuario.current.email,
          full_name: dadosUsuario.current.fullName,
          online_at: new Date().toISOString(),
        });
      });

    // Nome e e-mail vêm do perfil do usuário logado (o JWT não carrega o nome).
    supabase
      .from('profiles')
      .select('full_name')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        dadosUsuario.current = {
          email: dadosUsuario.current.email,
          fullName: (data as { full_name: string | null } | null)?.full_name ?? null,
        };
      });

    supabase.auth.getUser().then(({ data }) => {
      dadosUsuario.current = {
        email: data.user?.email ?? null,
        fullName: dadosUsuario.current.fullName,
      };
    });

    return () => {
      cancelado = true;
      void canal.untrack();
      void supabase.removeChannel(canal);
    };
  }, [userId]);

  return { usuarios, conectado, quantidade: usuarios.length };
}
