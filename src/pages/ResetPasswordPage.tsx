/**
 * Standalone page — renders OUTSIDE MainLayout (no BottomNavigation).
 * Listed in scripts/check-mobile-nav.mjs ALLOWLIST.
 * Reason: fluxo de recuperação de senha acessado via link de e-mail (sem
 * sessão completa); layout próprio standalone.
 * See docs/LAYOUTS.md §11 — Camada 0.
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Eye, EyeOff, CheckCircle, Shield } from 'lucide-react';
import { PageMeta } from '@/components/PageMeta';
import { PasswordStrength } from '@/components/ui/PasswordStrength';
import { getPasswordStrength, SENHA_MINIMA } from '@/lib/passwordPolicy';

/** Convite trazido pelo link que o administrador gera em Usuários. */
const lerConvite = () => {
  const dados = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const codigo = dados.get('convite');
  if (!codigo) return null;
  // Segundo link de quem já usou o convite: o servidor de login só aceita como troca de senha.
  const tipo: 'invite' | 'recovery' = dados.get('tipo') === 'recovery' ? 'recovery' : 'invite';
  return { codigo, tipo };
};

export default function ResetPasswordPage() {
  const [convite] = useState(lerConvite);
  const [conviteAceito, setConviteAceito] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        // User arrived via password recovery link
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Esta tela aceitava 6 caracteres e nada mais: era o caminho mais curto para
    // trocar uma senha forte por `senha1`. Passa a usar a mesma política do
    // cadastro (`@/lib/passwordPolicy`), que já barra senha vazada, repetição,
    // sequência e menos de 3 dos 5 requisitos.
    const forca = getPasswordStrength(password);
    if (forca.isBlocked) {
      setError(forca.blockReason ?? 'Senha muito fraca');
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas não coincidem');
      return;
    }

    setIsLoading(true);
    try {
      // O convite só é gasto aqui, com a senha já escolhida: abrir o link não o consome.
      if (convite && !conviteAceito) {
        const { error: conviteError } = await supabase.auth.verifyOtp({
          type: convite.tipo,
          token_hash: convite.codigo,
        });
        if (conviteError) {
          setError('Convite vencido ou já usado. Peça um novo ao administrador.');
          return;
        }
        setConviteAceito(true);
      }
      // `senha_criada` vai na mesma chamada: é o que diz ao administrador que o convite foi concluído.
      const { error: updateError } = await supabase.auth.updateUser({
        password,
        data: { senha_criada: true },
      });
      if (updateError) throw updateError;

      setIsSuccess(true);
      toast({ title: 'Senha atualizada!', description: 'Sua senha foi alterada com sucesso.' });
      setTimeout(() => navigate('/auth', { replace: true }), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar senha');
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <>
        <PageMeta title="Redefinir Senha" description="Redefina sua senha de acesso ao sistema" />
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-success/10 dark:bg-success/15 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="h-6 w-6 text-success dark:text-success" />
              </div>
              <CardTitle>Senha Atualizada!</CardTitle>
              <CardDescription>Redirecionando para o login...</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <PageMeta title="Redefinir Senha" description="Redefina sua senha de acesso ao sistema" />
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="w-full max-w-md">
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center">
              <Shield className="w-7 h-7 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-bold text-2xl text-foreground">VISÃO</h1>
              <p className="text-xs text-muted-foreground">
                {convite ? 'Criar acesso' : 'Redefinir Senha'}
              </p>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{convite ? 'Crie sua senha' : 'Nova Senha'}</CardTitle>
              <CardDescription>
                {convite
                  ? 'Você foi convidado para o VISÃO. Escolha a senha que vai usar para entrar.'
                  : 'Digite sua nova senha abaixo'}
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="password">Nova senha</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder={`Mínimo ${SENHA_MINIMA} caracteres`}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={isLoading}
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  {password.length > 0 && <PasswordStrength password={password} />}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirmar senha</Label>
                  <Input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Repita a senha"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isLoading}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Atualizando...
                    </>
                  ) : (
                    'Atualizar Senha'
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => navigate('/auth')}
                >
                  Voltar ao login
                </Button>
              </CardContent>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
