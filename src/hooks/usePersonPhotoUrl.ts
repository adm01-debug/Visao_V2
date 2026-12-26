import { useEffect, useState } from 'react';
import { assinarUrlDaFoto, extrairCaminhoDaFoto } from '@/lib/personPhotoUrl';

/**
 * Endereco pronto para `<img src>` a partir de `registered_persons.photo_url`.
 * Foto do cadastro vira link assinado; imagem externa e previa local passam direto.
 */
export function usePersonPhotoUrl(valor: string | null | undefined): string | undefined {
  const [assinada, setAssinada] = useState<{ valor: string; url: string | null } | null>(null);
  const precisaAssinar = extrairCaminhoDaFoto(valor) !== null;

  useEffect(() => {
    if (!valor || !precisaAssinar) return;
    let ativo = true;
    assinarUrlDaFoto(valor)
      .catch(() => null)
      .then((url) => {
        if (ativo) setAssinada({ valor, url });
      });
    return () => {
      ativo = false;
    };
  }, [valor, precisaAssinar]);

  if (!precisaAssinar) return valor || undefined;
  // Trocou de pessoa: o link anterior nao vale para a nova.
  if (!assinada || assinada.valor !== valor) return undefined;
  return assinada.url ?? undefined;
}
