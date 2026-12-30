import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { humanizeFunctionError } from '@/lib/edgeFunctionErrors';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';

interface Props {
  userId: string;
  email: string;
  onReativada: () => void;
}

/** Devolve o acesso de quem desativou a própria conta em Meu Perfil. */
export function ReativarConta({ userId, email, onReativada }: Props) {
  const [enviando, setEnviando] = useState(false);

  const reativar = async () => {
    setEnviando(true);
    try {
      const { error } = await supabase.functions.invoke('admin-users', {
        method: 'POST',
        body: { action: 'unblock', user_id: userId },
      });
      if (error) throw error;
      toast({ title: 'Conta reativada', description: `${email} já pode entrar de novo.` });
      onReativada();
    } catch (falha) {
      const { message } = await humanizeFunctionError(falha, 'Não foi possível reativar a conta');
      toast({ title: 'Erro ao reativar', description: message, variant: 'destructive' });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => void reativar()}
      disabled={enviando}
      aria-label={`Reativar a conta de ${email}`}
    >
      {enviando && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
      Reativar
    </Button>
  );
}
