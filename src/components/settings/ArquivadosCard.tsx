import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Archive, Loader2, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useUserRole } from '@/hooks/useUserRole';
import { Button } from '@/components/ui/button';
import { contarRegistros, quandoEPorQuem, type LoteArquivado } from '@/lib/arquivados';
import { SettingsSection } from './SettingsSection';

interface LoteDoSistema extends LoteArquivado {
  dono: string;
  dono_nome: string | null;
  /** Quais câmeras, pessoas ou zonas; vazio para registros, que são muitos. */
  nomes: string | null;
}

const CHAVE = ['arquivados', 'sistema'];
const idDoLote = (l: LoteDoSistema) => `${l.tabela}|${l.arquivado_em}|${l.dono}`;

/** Administrador: tudo o que foi arquivado, com o caminho de volta. */
export function ArquivadosCard() {
  const { isAdmin } = useUserRole();
  const queryClient = useQueryClient();
  const [voltando, setVoltando] = useState<string | null>(null);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: CHAVE,
    enabled: isAdmin,
    queryFn: async () => {
      const { data: lotes, error } = await supabase.rpc('listar_arquivados');
      if (error) throw error;
      return (lotes ?? []) as LoteDoSistema[];
    },
  });

  if (!isAdmin) return null;

  const desfazer = async (lote: LoteDoSistema) => {
    setVoltando(idDoLote(lote));
    const { data: linhas, error } = await supabase.rpc('desarquivar', {
      _tabela: lote.tabela,
      _arquivado_em: lote.arquivado_em,
      _dono: lote.dono,
    });
    setVoltando(null);
    if (error) {
      // 23505: outra câmera ocupou o canal do gravador. 55000: o dono do item também está arquivado.
      // Nos dois, a mensagem do banco diz o que fazer.
      const explicado = error.code === '23505' || error.code === '55000';
      toast.error(explicado ? error.message : 'Não foi possível desfazer');
      return;
    }
    toast.success(`De volta às listas: ${contarRegistros(lote.tabela, linhas ?? 0)}`);
    // Câmeras, pessoas e números voltam em várias telas: todas leem de novo.
    void queryClient.invalidateQueries();
  };

  return (
    <SettingsSection
      title="Arquivados"
      description="Nada é apagado. Desfazer devolve os registros às listas de quem os tinha."
      icon={Archive}
    >
      {isError ? (
        <div className="flex items-center justify-between gap-3 text-sm" role="alert">
          <span className="text-destructive">Não foi possível carregar os arquivados.</span>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Tentar de novo
          </Button>
        </div>
      ) : isPending ? (
        <Loader2 className="h-5 w-5 animate-spin" role="status" aria-label="Carregando" />
      ) : data.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nada arquivado.</p>
      ) : (
        <ul className="divide-y">
          {data.map((lote) => (
            <li key={idDoLote(lote)} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-medium">
                  {contarRegistros(lote.tabela, lote.quantidade)}
                  {lote.nomes ? ` (${lote.nomes})` : ''} de {lote.dono_nome ?? 'conta sem nome'}
                </p>
                <p className="text-xs text-muted-foreground">Arquivado {quandoEPorQuem(lote)}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void desfazer(lote)}
                disabled={voltando !== null}
              >
                {voltando === idDoLote(lote) ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Undo2 className="h-4 w-4 mr-2" />
                )}
                Desfazer
              </Button>
            </li>
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}
