/**
 * A própria pessoa desativa a conta. A função `delete-my-account` bloqueia o acesso e não apaga
 * nada; quem reativa é um administrador, em Gerenciamento de Usuários. Confirmação digitada porque
 * a pessoa não consegue voltar sozinha.
 */
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Loader2, UserX } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { humanizeFunctionError } from '@/lib/edgeFunctionErrors';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

const CONFIRMATION_WORD = 'DESATIVAR';

export function AccountDeletionCard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [deleting, setDeleting] = useState(false);

  const confirmed = typed.trim().toUpperCase() === CONFIRMATION_WORD;

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (deleting) return;
      setOpen(next);
      if (!next) setTyped('');
    },
    [deleting]
  );

  const deleteAccount = useCallback(async () => {
    if (!confirmed || deleting) return;
    setDeleting(true);
    try {
      const { error } = await supabase.functions.invoke('delete-my-account', { method: 'POST' });
      if (error) throw error;
      toast.success('Sua conta foi desativada. Nada foi apagado.');
      setOpen(false);
      setTyped('');
      await signOut();
      navigate('/auth', { replace: true });
    } catch (err) {
      const { message } = await humanizeFunctionError(err, 'Não foi possível desativar a conta');
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  }, [confirmed, deleting, navigate, signOut]);

  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <AlertTriangle className="w-5 h-5" />
          Desativar minha conta
        </CardTitle>
        <CardDescription>
          Bloqueia o seu acesso. Nada é apagado: câmeras, gravações, alertas e histórico continuam
          guardados.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          A conta <span className="font-medium">{user?.email ?? 'deste usuário'}</span> sai de todos
          os aparelhos. Para voltar, fale com o administrador do sistema.
        </p>
        <Button variant="destructive" onClick={() => setOpen(true)}>
          <UserX className="w-4 h-4 mr-2" />
          Desativar minha conta
        </Button>
      </CardContent>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Desativar a conta</DialogTitle>
            <DialogDescription>
              Você deixa de entrar no sistema até um administrador reativar a conta. Nada é apagado.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="delete-account-confirmation">
              Digite {CONFIRMATION_WORD} para confirmar
            </Label>
            <Input
              id="delete-account-confirmation"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              disabled={deleting}
              placeholder={CONFIRMATION_WORD}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={deleting}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={deleteAccount} disabled={!confirmed || deleting}>
              {deleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {deleting ? 'Desativando…' : 'Desativar conta'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
