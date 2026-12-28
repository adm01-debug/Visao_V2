import { Camera, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FiltroDeCameraAtivoProps {
  /** Nome da câmera filtrada; `undefined` quando ela não está mais na lista. */
  nomeDaCamera?: string;
  onLimpar: () => void;
}

/** Diz que a lista de alertas está filtrada por câmera e permite voltar a ver todas. */
export function FiltroDeCameraAtivo({ nomeDaCamera, onLimpar }: FiltroDeCameraAtivoProps) {
  return (
    <div
      role="status"
      className="flex items-center gap-2 p-2 rounded-lg bg-primary/10 border border-primary/20"
    >
      <Camera className="w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
      <span className="min-w-0 truncate text-sm text-foreground">
        Filtrando por: {nomeDaCamera ?? 'Câmera'}
      </span>
      <Button
        variant="ghost"
        size="sm"
        className="h-6 px-2 ml-auto text-xs"
        aria-label="Limpar filtro de câmera"
        onClick={onLimpar}
      >
        <X className="w-3 h-3 mr-1" aria-hidden="true" />
        Limpar
      </Button>
    </div>
  );
}
