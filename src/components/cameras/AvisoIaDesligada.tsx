import { Brain } from 'lucide-react';

interface AvisoIaDesligadaProps {
  desligadas: number;
  total: number;
}

/** Diz, na grade, quantas câmeras estão sem análise por IA e o que isso significa. */
export function AvisoIaDesligada({ desligadas, total }: AvisoIaDesligadaProps) {
  if (desligadas === 0) return null;
  const quais =
    total === 1
      ? 'nesta câmera'
      : desligadas === total
        ? `nas ${total} câmeras`
        : `em ${desligadas} de ${total} câmeras`;
  return (
    <div
      role="status"
      className="col-span-full flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3"
    >
      <Brain className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
      <p className="text-sm text-foreground">
        IA desligada {quais}. Sem a IA, a câmera não gera alerta por análise de imagem. Para ligar,
        abra o menu da câmera e escolha “Ligar IA”.
      </p>
    </div>
  );
}
