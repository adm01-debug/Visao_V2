/**
 * Exportação dos dados do titular — N-171 (LGPD art. 18, V).
 *
 * `AccountDeletionCard.tsx:82` mandava "Exporte antes o que precisar guardar" e
 * não havia exportação nenhuma. Este card é o destino dessa frase.
 *
 * O arquivo é gerado pela edge `export-my-data`, que lê as MESMAS tabelas que a
 * exclusão de conta apaga. Em `arquivos` vão só os caminhos no Storage: o
 * binário é baixado pela própria conta, e embutir vídeo em JSON estouraria
 * qualquer limite de resposta.
 */
import { useCallback, useState } from 'react';
import { Download, FileJson, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

interface ResumoDaExportacao {
  tabelas?: Record<string, { total?: number; truncado?: boolean; erro?: string }>;
  tabelasTruncadas?: string[];
  tabelasComErro?: string[];
  arquivos?: Record<string, string[]>;
}

/**
 * Causa legível de uma falha de `functions.invoke`.
 *
 * Em resposta não-2xx o cliente devolve `FunctionsHttpError` com a mensagem
 * genérica "Edge Function returned a non-2xx status code"; a causa real está no
 * corpo, em `err.context`. Mostrar só `err.message` entregaria o sintoma e
 * esconderia o motivo — numa tela de LGPD, o titular precisa saber por que a
 * exportação dele não saiu.
 */
async function motivoDaFalha(err: unknown): Promise<string> {
  const ctx = (err as { context?: { clone?: () => Response; text?: () => Promise<string> } })
    ?.context;
  if (ctx?.text) {
    try {
      const alvo = ctx.clone ? ctx.clone() : (ctx as unknown as Response);
      const texto = await alvo.text();
      if (texto) {
        try {
          const corpo = JSON.parse(texto) as { error?: unknown };
          if (typeof corpo.error === 'string' && corpo.error) return corpo.error;
        } catch {
          return texto.slice(0, 200);
        }
      }
    } catch {
      /* corpo ilegível: cai para a mensagem */
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return 'motivo desconhecido';
}

function contarLinhas(resumo: ResumoDaExportacao): number {
  return Object.values(resumo.tabelas ?? {}).reduce((s, t) => s + (t.total ?? 0), 0);
}

function contarArquivos(resumo: ResumoDaExportacao): number {
  return Object.values(resumo.arquivos ?? {}).reduce((s, l) => s + l.length, 0);
}

export function DataExportCard() {
  const { user } = useAuth();
  const [exportando, setExportando] = useState(false);
  const [ultimo, setUltimo] = useState<ResumoDaExportacao | null>(null);

  const exportar = useCallback(async () => {
    setExportando(true);
    try {
      const { data, error } = await supabase.functions.invoke('export-my-data');
      if (error) throw error;
      const resumo = (data ?? {}) as ResumoDaExportacao;

      // Download local, sem passar por servidor nenhum.
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `visao-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setUltimo(resumo);
      const linhas = contarLinhas(resumo);
      const arquivos = contarArquivos(resumo);
      toast.success(
        `Exportação pronta: ${linhas.toLocaleString('pt-BR')} registro(s) e ${arquivos} arquivo(s) listado(s).`
      );
    } catch (err) {
      const motivo = await motivoDaFalha(err);
      logger.warn('exportação de dados falhou', { motivo });
      toast.error(`Não foi possível exportar: ${motivo}`);
    } finally {
      setExportando(false);
    }
  }, []);

  const truncadas = ultimo?.tabelasTruncadas ?? [];
  const comErro = ultimo?.tabelasComErro ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileJson className="w-5 h-5 text-primary" aria-hidden="true" />
          Exportar meus dados
        </CardTitle>
        <CardDescription>
          Baixa, em um arquivo JSON, os dados pessoais ligados a esta conta — os mesmos que a
          exclusão de conta apaga. Direito de portabilidade (LGPD, art. 18, V).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Inclui câmeras, alertas, reconhecimentos, regras, preferências e a lista de arquivos
          guardados no Storage. Os arquivos entram como <span className="font-medium">caminho</span>
          : o conteúdo é baixado pela própria conta
          {user?.email ? ` (${user.email})` : ''}.
        </p>

        <Button onClick={() => void exportar()} disabled={exportando}>
          {exportando ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
          )}
          {exportando ? 'Preparando arquivo…' : 'Exportar meus dados'}
        </Button>

        {ultimo && (
          <div className="rounded-lg border bg-muted/30 p-3 text-xs space-y-1" role="status">
            <p className="font-medium text-foreground">
              {contarLinhas(ultimo).toLocaleString('pt-BR')} registro(s) · {contarArquivos(ultimo)}{' '}
              arquivo(s) listado(s)
            </p>
            {truncadas.length > 0 && (
              <p className="text-warning">
                Tabela(s) com mais registros do que o arquivo comporta, truncada(s):{' '}
                {truncadas.join(', ')}. Peça o restante ao responsável pelo sistema.
              </p>
            )}
            {comErro.length > 0 && (
              <p className="text-destructive">
                Não foi possível ler: {comErro.join(', ')}. O resto do arquivo está completo.
              </p>
            )}
            {truncadas.length === 0 && comErro.length === 0 && (
              <p className="text-muted-foreground">Nenhuma tabela truncada e nenhuma com erro.</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default DataExportCard;
