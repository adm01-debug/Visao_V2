import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { AvatarImage } from '@/components/ui/avatar';
import { usePersonPhotoUrl } from '@/hooks/usePersonPhotoUrl';

type PersonAvatarImageProps = Omit<ComponentPropsWithoutRef<typeof AvatarImage>, 'src'> & {
  /** Valor de `registered_persons.photo_url` ou previa local (`data:`). */
  photo: string | null | undefined;
};

/** Foto da pessoa dentro de um `<Avatar>`; sem foto, vale o `<AvatarFallback>`. */
export function PersonAvatarImage({ photo, ...props }: PersonAvatarImageProps) {
  const url = usePersonPhotoUrl(photo);
  return <AvatarImage src={url} {...props} />;
}

type PersonPhotoImgProps = Omit<ComponentPropsWithoutRef<'img'>, 'src' | 'alt'> & {
  photo: string | null | undefined;
  alt: string;
  fallback: ReactNode;
};

/** Foto da pessoa em `<img>` simples; sem link, mostra o `fallback`. */
export function PersonPhotoImg({ photo, alt, fallback, ...props }: PersonPhotoImgProps) {
  const url = usePersonPhotoUrl(photo);
  if (!url) return <>{fallback}</>;
  return <img src={url} alt={alt} loading="lazy" {...props} />;
}
