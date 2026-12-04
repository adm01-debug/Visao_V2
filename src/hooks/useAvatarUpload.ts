import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { validateFileSignature } from '@/lib/file-validation';
import { reassinarUrlDoAvatar } from '@/lib/avatarUrl';

export function useAvatarUpload() {
  const { user } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const uploadAvatar = async (file: File) => {
    if (!user) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Arquivo muito grande. Máximo 5MB.');
      return;
    }
    const isValid = await validateFileSignature(file, file.type);
    if (!isValid) {
      toast.error('Formato de arquivo inválido ou corrompido.');
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const filePath = `${user.id}/avatar.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Bucket `avatars` e privado: a URL publica nunca abre.
      const url = await reassinarUrlDoAvatar(filePath);

      await supabase
        .from('profiles')
        .update({ avatar_url: url, updated_at: new Date().toISOString() })
        .eq('user_id', user.id);

      setAvatarUrl(url);
      toast.success('Avatar atualizado!');
    } catch (_error) {
      toast.error('Erro ao enviar avatar');
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    if (!user) return;
    setUploading(true);
    try {
      await supabase
        .from('profiles')
        .update({ avatar_url: null, updated_at: new Date().toISOString() })
        .eq('user_id', user.id);

      setAvatarUrl(null);
      toast.success('Avatar removido!');
    } catch (_error) {
      toast.error('Erro ao remover avatar');
    } finally {
      setUploading(false);
    }
  };

  return { uploading, uploadAvatar, removeAvatar, avatarUrl, setAvatarUrl };
}
