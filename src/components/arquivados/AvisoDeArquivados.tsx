import { useQuery } from '@tanstack/react-query';
import { Archive } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { buscarArquivados, explicarArquivados, type TabelaArquivavel } from '@/lib/arquivados';

interface Props {
  tabelas: readonly TabelaArquivavel[];
  desde?: Date;
  ate?: Date;
}

/** Explica por que um número diminuiu: o que foi arquivado, quando, por quem e o motivo. */
export function AvisoDeArquivados({ tabelas, desde, ate }: Props) {
  const { user } = useAuth();
  const { data, isError } = useQuery({
    queryKey: [
      'arquivados',
      user?.id ?? null,
      ...tabelas,
      desde?.toISOString() ?? null,
      ate?.toISOString() ?? null,
    ],
    queryFn: () => buscarArquivados(tabelas, desde, ate),
    enabled: Boolean(user?.id),
  });

  const texto = isError
    ? 'Não foi possível conferir se há registros arquivados fora destes números.'
    : explicarArquivados(data ?? []);
  if (!texto) return null;

  return (
    <p className="flex items-start gap-2 text-xs text-muted-foreground" role="note">
      <Archive className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden="true" />
      <span>{texto}</span>
    </p>
  );
}
