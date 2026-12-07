import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MessageSquare, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { PageMeta } from '@/components/PageMeta';
import { PageContent } from '@/components/layout/MainLayout';

interface FeedbackRow {
  id: string;
  user_id: string;
  tipo: 'bug' | 'feature' | 'other';
  mensagem: string;
  nota: number | null;
  status: 'novo' | 'em_analise' | 'resolvido' | 'descartado';
  pagina: string | null;
  created_at: string;
}

const TIPO_LABEL: Record<FeedbackRow['tipo'], string> = {
  bug: 'Problema',
  feature: 'Sugestão',
  other: 'Outro',
};

const STATUS_LABEL: Record<FeedbackRow['status'], string> = {
  novo: 'Novo',
  em_analise: 'Em análise',
  resolvido: 'Resolvido',
  descartado: 'Descartado',
};

const STATUS_VARIANT: Record<
  FeedbackRow['status'],
  'default' | 'secondary' | 'destructive' | 'outline'
> = {
  novo: 'default',
  em_analise: 'secondary',
  resolvido: 'outline',
  descartado: 'destructive',
};

/**
 * N-242 — triagem do feedback enviado pelo `FeedbackWidget`.
 * A escrita é barrada pela policy `feedback_update_admin`; a rota já exige
 * `minRole="admin"`, mas o banco é quem garante.
 */
export default function AdminFeedbackPage() {
  const [linhas, setLinhas] = useState<FeedbackRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [salvandoId, setSalvandoId] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro(null);
    const { data, error } = await supabase
      .from('app_feedback')
      .select('id, user_id, tipo, mensagem, nota, status, pagina, created_at')
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      setErro(error.message);
      setLinhas([]);
    } else {
      setLinhas((data ?? []) as FeedbackRow[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const mudarStatus = async (id: string, status: FeedbackRow['status']) => {
    setSalvandoId(id);
    const { error } = await supabase.from('app_feedback').update({ status }).eq('id', id);
    setSalvandoId(null);
    if (error) {
      toast.error('Não foi possível atualizar o status.');
      return;
    }
    setLinhas((atual) => atual.map((l) => (l.id === id ? { ...l, status } : l)));
  };

  const novos = linhas.filter((l) => l.status === 'novo').length;

  return (
    <PageContent>
      <PageMeta title="Feedback" description="Feedback enviado pelos usuários do sistema" />

      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Feedback</h1>
          <p className="text-sm text-muted-foreground">
            {loading ? 'Carregando…' : `${linhas.length} registros · ${novos} novos`}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void carregar()} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      {erro && (
        <Card className="mb-4 border-destructive/40">
          <CardContent className="py-4 text-sm text-destructive">
            Não foi possível carregar o feedback: {erro}
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : linhas.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
            <MessageSquare className="h-8 w-8" />
            <p>Nenhum feedback recebido ainda.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {linhas.map((l) => (
            <Card key={l.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{TIPO_LABEL[l.tipo]}</Badge>
                  <Badge variant={STATUS_VARIANT[l.status]}>{STATUS_LABEL[l.status]}</Badge>
                  {l.nota !== null && (
                    <span aria-label={l.nota === 1 ? 'Positivo' : 'Negativo'}>
                      {l.nota === 1 ? '👍' : '👎'}
                    </span>
                  )}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {format(new Date(l.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                  </span>
                </div>
                <CardTitle className="sr-only">Feedback</CardTitle>
                <CardDescription className="text-xs">
                  {l.pagina ? `Enviado em ${l.pagina}` : 'Página não informada'}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <p className="whitespace-pre-wrap text-sm">{l.mensagem}</p>
                <Select
                  value={l.status}
                  onValueChange={(v) => void mudarStatus(l.id, v as FeedbackRow['status'])}
                  disabled={salvandoId === l.id}
                >
                  <SelectTrigger className="w-[170px] shrink-0" aria-label="Status do feedback">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(STATUS_LABEL) as FeedbackRow['status'][]).map((s) => (
                      <SelectItem key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageContent>
  );
}
