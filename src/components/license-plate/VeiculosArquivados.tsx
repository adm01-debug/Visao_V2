import { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Archive, Loader2, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import type { VeiculoArquivado } from './useLicensePlateData';

interface Props {
  veiculos: VeiculoArquivado[];
  erro: boolean;
  onRecarregar: () => unknown;
  onTrazerDeVolta: (id: string) => Promise<void>;
}

/** Veículos fora do cadastro, com o caminho de volta. Sem nenhum, não ocupa a tela. */
export function VeiculosArquivados({ veiculos, erro, onRecarregar, onTrazerDeVolta }: Props) {
  const { user } = useAuth();
  const [voltando, setVoltando] = useState<string | null>(null);

  if (!erro && veiculos.length === 0) return null;

  const trazerDeVolta = async (id: string) => {
    setVoltando(id);
    await onTrazerDeVolta(id);
    setVoltando(null);
  };

  return (
    <Card className="mt-4 border-border/40 bg-card/60">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Archive className="h-4 w-4" aria-hidden="true" />
          Arquivados
        </CardTitle>
        <CardDescription>Fora das listas e do reconhecimento de placas</CardDescription>
      </CardHeader>
      <CardContent>
        {erro ? (
          <div className="flex items-center justify-between gap-3 text-sm" role="alert">
            <span className="text-destructive">Não foi possível carregar os arquivados.</span>
            <Button variant="outline" size="sm" onClick={() => void onRecarregar()}>
              Tentar de novo
            </Button>
          </div>
        ) : (
          <ul className="divide-y">
            {veiculos.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium">
                    <span className="font-mono">{v.plate}</span>
                    {v.owner_name ? ` (${v.owner_name})` : ''}
                    {v.dono !== user?.id ? ` de ${v.dono_nome ?? 'conta sem nome'}` : ''}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Arquivado em{' '}
                    {format(new Date(v.arquivado_em), 'dd/MM/yyyy HH:mm', { locale: ptBR })} por{' '}
                    {v.arquivado_por}
                    {v.motivo ? ` (${v.motivo})` : ''}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void trazerDeVolta(v.id)}
                  disabled={voltando !== null}
                  aria-label={`Trazer de volta ${v.plate}`}
                >
                  {voltando === v.id ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Undo2 className="h-4 w-4 mr-2" />
                  )}
                  Trazer de volta
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
