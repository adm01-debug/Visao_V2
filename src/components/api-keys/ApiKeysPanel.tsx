import { useState } from 'react';
import { AlertCircle, Copy, KeyRound, Loader2, Plus, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import {
  endpointDaApi,
  LIMITE_CHAVES_ATIVAS,
  useApiKeys,
  type ApiKeyRow,
} from '@/hooks/useApiKeys';

function formatarData(iso: string | null): string {
  return iso ? new Date(iso).toLocaleString('pt-BR') : '—';
}

function Situacao({ chave }: { chave: ApiKeyRow }) {
  if (chave.revoked_at) return <Badge variant="secondary">Revogada</Badge>;
  if (chave.expires_at && new Date(chave.expires_at) <= new Date()) {
    return <Badge variant="outline">Expirada</Badge>;
  }
  return <Badge>Ativa</Badge>;
}

/**
 * N-182 — chaves de integrador para a API REST v1.
 * A chave completa aparece uma única vez, logo após a criação.
 */
export function ApiKeysPanel() {
  const { toast } = useToast();
  const { chaves, carregando, erro, ativas, limiteAtingido, criar, revogar } = useApiKeys();
  const [nome, setNome] = useState('');
  const [expira, setExpira] = useState('');
  const [chaveNova, setChaveNova] = useState<string | null>(null);

  const novaChave = () => {
    const valor = nome.trim();
    if (!valor) return;
    criar.mutate(
      { name: valor, expiresAt: expira ? new Date(`${expira}T23:59:59`).toISOString() : null },
      {
        onSuccess: (chave) => {
          setChaveNova(chave.key);
          setNome('');
          setExpira('');
          toast({
            title: 'Chave criada',
            description: `“${chave.name}” já pode ser usada.`,
          });
        },
        onError: (e) =>
          toast({
            title: 'Não foi possível criar',
            description: e.message,
            variant: 'destructive',
          }),
      }
    );
  };

  const copiar = async () => {
    if (!chaveNova) return;
    try {
      await navigator.clipboard.writeText(chaveNova);
      toast({
        title: 'Chave copiada',
        description: 'Guarde em local seguro — ela não aparece de novo.',
      });
    } catch {
      toast({
        title: 'Copie manualmente',
        description: chaveNova,
        variant: 'destructive',
      });
    }
  };

  const removeOuRevoga = (chave: ApiKeyRow) => {
    revogar.mutate(chave.id, {
      onSuccess: (r) =>
        toast({
          title: r.deleted ? 'Chave removida' : 'Chave revogada',
          description: r.deleted
            ? 'A linha saiu da lista.'
            : 'Integrações que usavam essa chave recebem 401 a partir de agora.',
        }),
      onError: (e) =>
        toast({
          title: 'Não foi possível revogar',
          description: e.message,
          variant: 'destructive',
        }),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
          Chaves de integrador
        </CardTitle>
        <CardDescription>
          {ativas} de {LIMITE_CHAVES_ATIVAS} chaves ativas · envie no header{' '}
          <code className="text-xs">X-Api-Key</code> ou{' '}
          <code className="text-xs">Authorization: Bearer</code> para{' '}
          <code className="text-xs break-all">{endpointDaApi()}</code>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {chaveNova && (
          <Alert className="border-primary/50">
            <AlertDescription className="space-y-2">
              <p className="text-sm">
                Esta é a única vez que a chave aparece. Copie agora e guarde no gerenciador de
                segredos da integração.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="flex-1 basis-full rounded bg-muted px-2 py-1 text-xs break-all">
                  {chaveNova}
                </code>
                <Button size="sm" variant="outline" onClick={() => void copiar()}>
                  <Copy className="mr-1 h-4 w-4" aria-hidden="true" /> Copiar
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setChaveNova(null)}>
                  Já guardei
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            novaChave();
          }}
        >
          <div className="min-w-[200px] flex-1 space-y-1">
            <Label htmlFor="api-key-nome">Nome da integração</Label>
            <Input
              id="api-key-nome"
              value={nome}
              maxLength={60}
              placeholder="Ex.: ERP da matriz"
              onChange={(e) => setNome(e.target.value)}
              disabled={limiteAtingido || criar.isPending}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="api-key-expira">Expira em (opcional)</Label>
            <Input
              id="api-key-expira"
              type="date"
              value={expira}
              onChange={(e) => setExpira(e.target.value)}
              disabled={limiteAtingido || criar.isPending}
            />
          </div>
          <Button type="submit" disabled={!nome.trim() || limiteAtingido || criar.isPending}>
            {criar.isPending ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
            )}
            Criar chave
          </Button>
        </form>

        {limiteAtingido && (
          <p className="text-sm text-muted-foreground">
            Limite de {LIMITE_CHAVES_ATIVAS} chaves ativas atingido. Revogue uma para criar outra.
          </p>
        )}

        {carregando && (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        )}

        {erro && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            <AlertDescription>Erro ao carregar chaves: {erro.message}</AlertDescription>
          </Alert>
        )}

        {!carregando && !erro && chaves.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nenhuma chave criada. Sem chave, só o login normal acessa a API.
          </p>
        )}

        {chaves.length > 0 && (
          <ul className="divide-y divide-border">
            {chaves.map((chave) => (
              <li key={chave.id} className="flex flex-wrap items-center gap-2 py-3 text-sm">
                <code className="font-mono">{chave.key_prefix}…</code>
                <span className="flex-1 truncate">{chave.name}</span>
                <Situacao chave={chave} />
                <span className="text-xs text-muted-foreground">
                  criada {formatarData(chave.created_at)} · usada {formatarData(chave.last_used_at)}
                  {chave.expires_at ? ` · expira ${formatarData(chave.expires_at)}` : ''}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={chave.revoked_at ? `Remover ${chave.name}` : `Revogar ${chave.name}`}
                  disabled={revogar.isPending}
                  onClick={() => removeOuRevoga(chave)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default ApiKeysPanel;
