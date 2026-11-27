/**
 * Purga de objetos do Storage pertencentes a um titular (exclusão de conta / LGPD).
 *
 * Por que pela API e não por SQL: apagar linhas de `storage.objects` deixa o
 * binário órfão no backend do Storage. A API `remove()` é o caminho suportado.
 *
 * Layout real dos buckets do projeto:
 *   - `avatars`      -> `{user_id}/avatar.{ext}`
 *   - `camera-clips` -> `{user_id}/{camera_id}/{ts}_clip.webm` e `{ts}_thumb.jpg`
 */

export interface StorageObjectEntry {
  name: string;
  id: string | null;
}

/** Client de UM bucket (`supabase.storage.from(bucket)`). */
export interface StorageBucketClientLike {
  list(
    prefix: string,
    options?: { limit?: number; offset?: number }
  ): Promise<{ data: StorageObjectEntry[] | null; error: { message: string } | null }>;
  remove(paths: string[]): Promise<{ error: { message: string } | null }>;
}

/** Client de Storage (`supabase.storage`), que resolve o bucket por `from`. */
export interface StorageClientLike {
  from(bucket: string): StorageBucketClientLike;
}

const PAGE = 1000;
const MAX_DEPTH = 3;

function isMissingBucket(message: string): boolean {
  return /bucket not found/i.test(message);
}

async function collectFolder(
  bucket: StorageBucketClientLike,
  prefix: string,
  depth: number,
  files: string[]
): Promise<void> {
  let offset = 0;
  for (;;) {
    const { data, error } = await bucket.list(prefix, { limit: PAGE, offset });
    if (error) {
      if (isMissingBucket(error.message)) return;
      throw new Error(`Falha ao listar ${prefix}: ${error.message}`);
    }
    const entries = data ?? [];
    for (const entry of entries) {
      const path = `${prefix}/${entry.name}`;
      if (entry.id === null) {
        if (depth < MAX_DEPTH) await collectFolder(bucket, path, depth + 1, files);
      } else {
        files.push(path);
      }
    }
    if (entries.length < PAGE) return;
    offset += PAGE;
  }
}

async function removeInBatches(bucket: StorageBucketClientLike, paths: string[]): Promise<number> {
  let removed = 0;
  for (let i = 0; i < paths.length; i += PAGE) {
    const batch = paths.slice(i, i + PAGE);
    const { error } = await bucket.remove(batch);
    if (error) throw new Error(`Falha ao remover objetos: ${error.message}`);
    removed += batch.length;
  }
  return removed;
}

/** Remove tudo sob `{userId}/` em um bucket (recursivo). Retorna quantos objetos saíram. */
export async function purgeUserStorage(
  bucket: StorageBucketClientLike,
  userId: string
): Promise<number> {
  const files: string[] = [];
  await collectFolder(bucket, userId, 0, files);
  if (files.length === 0) return 0;
  return removeInBatches(bucket, files);
}

/**
 * Buckets que guardam arquivo do titular. A ordem importa pouco, mas a chamada
 * acontece ANTES do expurgo SQL: prometer exclusão com arquivo ainda no Storage
 * seria falso (e o objeto perderia a referência que permite encontrá-lo).
 */
export const USER_BUCKETS = ['avatars', 'camera-clips'] as const;

export async function purgeAllUserStorage(
  client: StorageClientLike,
  userId: string
): Promise<{ [bucket: string]: number }> {
  const result: { [bucket: string]: number } = {};
  for (const bucket of USER_BUCKETS) {
    result[bucket] = await purgeUserStorage(client.from(bucket), userId);
  }
  return result;
}
