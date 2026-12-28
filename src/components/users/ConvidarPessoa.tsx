import { useState } from 'react';
import { Check, Copy, Loader2, UserPlus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { AppRole } from '@/hooks/useUserRole';
import { motivoDeErroDeEdge } from '@/lib/edgeErrorReason';

interface ConvidarPessoaProps {
  papeis: Record<AppRole, string>;
  /** Chamado quando a conta foi criada, para a lista recarregar. */
  onConvidada: () => void;
}

/** Cria a conta de uma pessoa nova e mostra o link que o administrador entrega a ela. */
export function ConvidarPessoa({ papeis, onConvidada }: ConvidarPessoaProps) {
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [papel, setPapel] = useState<AppRole>('viewer');
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const mudarAberto = (abrir: boolean) => {
    setAberto(abrir);
    if (abrir) return;
    setNome('');
    setEmail('');
    setPapel('viewer');
    setErro(null);
    setLink(null);
    setCopiado(false);
  };

  const gerar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setErro(null);
    setGerando(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-users', {
        method: 'POST',
        body: { action: 'invite', email, full_name: nome.trim() || undefined, role: papel },
      });
      if (error) throw new Error(await motivoDeErroDeEdge(error));
      if (!data?.link) throw new Error('O convite não foi criado. Tente novamente.');
      setLink(data.link);
      onConvidada();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível convidar.');
    } finally {
      setGerando(false);
    }
  };

  const copiar = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
    } catch {
      setErro('Não foi possível copiar. Selecione o link e copie.');
    }
  };

  return (
    <Dialog open={aberto} onOpenChange={mudarAberto}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus className="h-4 w-4 mr-2" aria-hidden="true" />
          Convidar pessoa
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{link ? 'Convite pronto' : 'Convidar pessoa'}</DialogTitle>
          <DialogDescription>
            {link
              ? `Envie este link só para ${email}. Vale por 1 hora e para um uso. Se vencer, convide de novo com o mesmo e-mail.`
              : 'A pessoa recebe um link para criar a própria senha.'}
          </DialogDescription>
        </DialogHeader>
        {erro && (
          <Alert variant="destructive">
            <AlertDescription>{erro}</AlertDescription>
          </Alert>
        )}
        {link ? (
          <>
            <Input
              readOnly
              value={link}
              aria-label="Link do convite"
              onFocus={(e) => e.target.select()}
            />
            <DialogFooter className="gap-2 sm:gap-0">
              <Button variant="outline" onClick={() => mudarAberto(false)}>
                Fechar
              </Button>
              <Button onClick={copiar}>
                {copiado ? (
                  <Check className="h-4 w-4 mr-2" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 mr-2" aria-hidden="true" />
                )}
                {copiado ? 'Copiado' : 'Copiar link'}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={gerar} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="convite-nome">Nome</Label>
              <Input
                id="convite-nome"
                value={nome}
                maxLength={100}
                onChange={(e) => setNome(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="convite-email">E-mail</Label>
              <Input
                id="convite-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="convite-papel">Papel</Label>
              <Select value={papel} onValueChange={(v) => setPapel(v as AppRole)}>
                <SelectTrigger id="convite-papel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(papeis) as AppRole[]).map((p) => (
                    <SelectItem key={p} value={p}>
                      {papeis[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={gerando}>
                {gerando && <Loader2 className="h-4 w-4 mr-2 animate-spin" aria-hidden="true" />}
                Gerar convite
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
