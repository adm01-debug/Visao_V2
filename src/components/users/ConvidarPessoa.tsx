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

const VALIDADE =
  'Vale por 1 hora e para um uso. Se vencer, gere um novo link na lista de usuários.';

/** Chama a função de usuários e devolve o link, ou lança com o motivo que veio do servidor. */
async function pedirLink(corpo: Record<string, unknown>): Promise<string> {
  const { data, error } = await supabase.functions.invoke('admin-users', {
    method: 'POST',
    body: corpo,
  });
  if (error) throw new Error(await motivoDeErroDeEdge(error));
  if (!data?.link) throw new Error('O link não foi criado. Tente novamente.');
  return data.link;
}

function EntregaDoLink({ link, onFechar }: { link: string; onFechar: () => void }) {
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
    } catch {
      setErro('Não foi possível copiar. Selecione o link e copie.');
    }
  };

  return (
    <>
      {erro && (
        <Alert variant="destructive">
          <AlertDescription>{erro}</AlertDescription>
        </Alert>
      )}
      <Input
        readOnly
        value={link}
        aria-label="Link do convite"
        onFocus={(e) => e.target.select()}
      />
      <DialogFooter className="gap-2 sm:gap-0">
        <Button variant="outline" onClick={onFechar}>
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
  );
}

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

  const mudarAberto = (abrir: boolean) => {
    setAberto(abrir);
    if (abrir) return;
    setNome('');
    setEmail('');
    setPapel('viewer');
    setErro(null);
    setLink(null);
  };

  const gerar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setErro(null);
    setGerando(true);
    try {
      setLink(
        await pedirLink({
          action: 'invite',
          email,
          full_name: nome.trim() || undefined,
          role: papel,
        })
      );
      onConvidada();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível convidar.');
    } finally {
      setGerando(false);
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
              ? `Envie este link só para ${email}. ${VALIDADE}`
              : 'A pessoa recebe um link para criar a própria senha.'}
          </DialogDescription>
        </DialogHeader>
        {erro && (
          <Alert variant="destructive">
            <AlertDescription>{erro}</AlertDescription>
          </Alert>
        )}
        {link ? (
          <EntregaDoLink link={link} onFechar={() => mudarAberto(false)} />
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

/** Outro link para quem foi convidado e ainda não criou a senha. Não muda o papel. */
export function NovoLinkDeConvite({ userId, email }: { userId: string; email: string }) {
  const [aberto, setAberto] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);

  const mudarAberto = async (abrir: boolean) => {
    setAberto(abrir);
    setErro(null);
    setLink(null);
    if (!abrir) return;
    setGerando(true);
    try {
      setLink(await pedirLink({ action: 'new_link', user_id: userId }));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível gerar o link.');
    } finally {
      setGerando(false);
    }
  };

  return (
    <Dialog open={aberto} onOpenChange={(abrir) => void mudarAberto(abrir)}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" aria-label={`Gerar novo link para ${email}`}>
          Novo link
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Novo link de convite</DialogTitle>
          <DialogDescription>{`Envie este link só para ${email}. ${VALIDADE}`}</DialogDescription>
        </DialogHeader>
        {erro && (
          <Alert variant="destructive">
            <AlertDescription>{erro}</AlertDescription>
          </Alert>
        )}
        {gerando && (
          <Loader2
            className="h-5 w-5 mx-auto animate-spin"
            role="status"
            aria-label="Gerando link"
          />
        )}
        {link && <EntregaDoLink link={link} onFechar={() => void mudarAberto(false)} />}
      </DialogContent>
    </Dialog>
  );
}
