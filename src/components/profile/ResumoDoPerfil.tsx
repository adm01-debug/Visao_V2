import { Camera } from 'lucide-react';
import { differenceInCalendarDays } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useResumoDoPerfil } from '@/hooks/useResumoDoPerfil';

interface Props {
  userId: string | undefined;
  /** Quando a conta foi criada (ISO). */
  contaDesde: string | undefined;
}

export function ResumoDoPerfil({ userId, contaDesde }: Props) {
  const { data, isPending, isError, refetch } = useResumoDoPerfil(userId);
  const diasDeConta = contaDesde
    ? Math.max(0, differenceInCalendarDays(new Date(), new Date(contaDesde)))
    : null;
  const confirmadas = data?.deteccoesConfirmadas;

  const itens = [
    { rotulo: 'Câmeras cadastradas', valor: data?.cameras, cor: 'text-primary' },
    { rotulo: 'Alertas hoje', valor: data?.alertasHoje, cor: 'text-warning' },
    {
      rotulo: confirmadas === null ? 'Nenhuma detecção revisada' : 'Detecções confirmadas',
      valor: confirmadas === null ? undefined : `${confirmadas}%`,
      cor: 'text-success',
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="h-5 w-5" />
          Estatísticas de Uso
        </CardTitle>
        <CardDescription>Seu resumo de atividade no sistema</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isError && (
          <div role="alert" className="flex items-center justify-between gap-3 text-sm">
            <span className="text-destructive">Não foi possível carregar os números agora.</span>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}
        <dl className="grid gap-4 md:grid-cols-4">
          {itens.map(({ rotulo, valor, cor }) => (
            <div
              key={rotulo}
              className="flex flex-col-reverse text-center p-4 bg-muted/50 rounded-lg"
            >
              <dt className="text-sm text-muted-foreground">{rotulo}</dt>
              <dd className={`text-3xl font-bold ${cor}`}>
                {isPending ? <Skeleton className="h-9 w-16 mx-auto" /> : (valor ?? '—')}
              </dd>
            </div>
          ))}
          <div className="flex flex-col-reverse text-center p-4 bg-muted/50 rounded-lg">
            <dt className="text-sm text-muted-foreground">Dias de conta</dt>
            <dd className="text-3xl font-bold text-foreground">{diasDeConta ?? '—'}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
