import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EstadoErroProps {
  titulo: string;
  onTentarNovamente: () => void;
}

/** A busca falhou: nao confundir com lista vazia. */
export function EstadoErro({ titulo, onTentarNovamente }: EstadoErroProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-center"
    >
      <AlertTriangle className="h-5 w-5 text-destructive" aria-hidden="true" />
      <p className="text-sm font-medium text-foreground">{titulo}</p>
      <Button variant="outline" size="sm" onClick={onTentarNovamente}>
        <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
        Tentar novamente
      </Button>
    </div>
  );
}
