/**
 * Purga de objetos do Storage pertencentes a um titular (exclusão de conta / LGPD).
 *
 * Por que pela API e não por SQL: apagar linhas de `storage.objects` deixa o
 * binário órfão no backend do Storage. A API `remove()` é o caminho suportado.
 *
 * Layout real dos buckets do projeto (todos com o dono no primeiro nivel):
 *   - `avatars`           -> `{user_id}/avatar.{ext}`
 *   - `camera-clips`      -> `{user_id}/{camera_id}/{ts}_clip.webm` e `{ts}_thumb.jpg`
 *   - `camera-snapshots`  -> `{user_id}/{camera_id}/{ts}_{checksum}.jpg`
 *   - `camera-continuous` -> `{user_id}/{camera_id}/{ts}_{checksum}.mp4`
 *   - `site-plans`        -> `{user_id}/{uuid}.{ext}`
 *   - `person-photos`     -> `{user_id}/{arquivo}` — foto do cadastro de
 *     pessoas, dado biometrico (LGPD art. 11). Escrito por
 *     `PersonFormDialog.tsx:183` via `useStorage`, que monta o caminho como
 *     `options.folder ?? user.id` (`useStorage.ts:163`) e nao recebe `folder`
 *     de nenhum chamador.
 *   - `nvr-recordings`    -> `{user_id}/{id}.{ext}` — documentado em
 *     `nvr-recording-convert/index.ts:6,11`.
 *   - `camera-thumbnails` -> `{user_id}/{arquivo}` — declarado em
 *     `useStorage.ts:290`; sem escritor hoje, e o unico caminho de escrita
 *     declarado e o mesmo `useStorage`, de onde herda o layout.
 *
 * Correcao de um registro anterior deste arquivo: a nota dizia que o bucket
 * `faces` ficava de fora por nao ter o dono no caminho. Medido em producao em
 * 2026-12-02, `storage.buckets` tem 10 buckets e **nenhum chamado `faces`**; o
 * unico codigo que escreveria nele e `src/hooks/useFaceRecognition.ts:108-116`,
 * hook orfao com zero importadores que usa `.from('faces' as never)` — o cast
 * existe justamente porque o bucket nao esta nos tipos gerados. Nao havia nada
 * a purgar ali; o vao real eram os tres buckets acima.
 *
 *   - `heatmap-snapshots` -> `{user_id}/{arquivo}`
 *   - `recordings`        -> `{user_id}/{arquivo}`
 *
 * Correcao de uma nota anterior DESTE arquivo, que dizia que `recordings` e
 * `heatmap-snapshots` ficavam de fora porque "nenhum codigo os referencia" e
 * porque "o layout nao foi verificado". As duas afirmacoes estao erradas:
 *   - `supabase/functions/public-api/index.ts:386-388` serve clipe de
 *     `video_clips` com `storage.from('recordings').createSignedUrl(...)`.
 *   - o layout `{user_id}/` dos dois nao e so verificavel, e IMPOSTO pelo
 *     banco: `supabase/migrations/20260404155413_*.sql:67-70,85-88` cria
 *     `recordings_insert_own` e `heatmap_snapshots_insert_own` com
 *     `WITH CHECK (bucket_id = '<bucket>' AND (storage.foldername(name))[1] =
 *     auth.uid()::text)`, mais as equivalentes de SELECT/UPDATE/DELETE, e
 *     `20260404164601_*.sql:5` deixou os dois privados.
 * Com o layout imposto, os dois entram na lista. O custo de incluir e uma
 * chamada `list` por bucket quando nao ha objeto, o mesmo argumento que ja
 * justificava manter `camera-continuous` aqui.
 *
 * Limite honesto: objeto gravado ANTES de 2026-04-04, quando a policy de
 * INSERT de `heatmap-snapshots` ainda nao exigia prefixo
 * (`20260315200012_*.sql:11`), pode nao ter `{user_id}/` no caminho e nao
 * seria varrido. Medido em producao em 2026-12-02, `storage.objects` tem 0
 * linhas em todos os buckets, logo nao existe objeto nessa condicao.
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

/**
 * Remove em lotes sem abortar no primeiro erro: um lote que falha nao impede os
 * lotes seguintes. A exclusao de conta precisa disso — o expurgo SQL ja rodou e
 * o acesso sai em seguida, entao abortar aqui so trocaria "arquivo orfao" por
 * "titular sem como repetir a limpeza".
 */
async function removeInBatchesTolerant(
  bucket: StorageBucketClientLike,
  paths: string[]
): Promise<{ removed: number; failed: string[]; errors: string[] }> {
  let removed = 0;
  const failed: string[] = [];
  const errors: string[] = [];
  for (let i = 0; i < paths.length; i += PAGE) {
    const batch = paths.slice(i, i + PAGE);
    const { error } = await bucket.remove(batch);
    if (error) {
      failed.push(...batch);
      errors.push(error.message);
    } else {
      removed += batch.length;
    }
  }
  return { removed, failed, errors };
}

async function removeInBatches(bucket: StorageBucketClientLike, paths: string[]): Promise<number> {
  const { removed, failed, errors } = await removeInBatchesTolerant(bucket, paths);
  if (failed.length > 0) throw new Error(`Falha ao remover objetos: ${errors[0]}`);
  return removed;
}

/** Coleta recursiva dos objetos sob `{userId}/` de um bucket. Nao remove nada. */
export async function collectUserStorage(
  bucket: StorageBucketClientLike,
  userId: string
): Promise<string[]> {
  const files: string[] = [];
  await collectFolder(bucket, userId, 0, files);
  return files;
}

/** Remove tudo sob `{userId}/` em um bucket (recursivo). Retorna quantos objetos saíram. */
export async function purgeUserStorage(
  bucket: StorageBucketClientLike,
  userId: string
): Promise<number> {
  const files = await collectUserStorage(bucket, userId);
  if (files.length === 0) return 0;
  return removeInBatches(bucket, files);
}

/**
 * Buckets que guardam arquivo do titular, todos com o dono no primeiro nivel
 * do caminho. Bucket que nao existir no projeto e ignorado (`isMissingBucket`),
 * entao incluir `camera-continuous` nao quebra projeto que nunca gravou video
 * continuo.
 */
export const USER_BUCKETS = [
  'avatars',
  'camera-clips',
  'camera-snapshots',
  'camera-continuous',
  'site-plans',
  // Faltavam na lista, com layout `{user_id}/` verificado no codigo que escreve.
  // `person-photos` e o mais grave: e a foto biometrica do cadastro de pessoas,
  // e a exclusao de conta a deixava no Storage.
  'person-photos',
  'nvr-recordings',
  'camera-thumbnails',
  // Layout `{user_id}/` IMPOSTO por RLS (ver o cabecalho). Sem estes dois, o
  // clipe e o instantaneo do titular sobreviviam a exclusao da conta e, depois
  // de `auth.admin.deleteUser`, ninguem mais conseguiria enumera-los.
  'recordings',
  'heatmap-snapshots',
] as const;

/** Mapa bucket -> caminhos dos objetos do titular. */
export type UserStoragePaths = { [bucket: string]: string[] };

/**
 * Primeira metade da purga: apenas ENUMERA os objetos do titular.
 *
 * A exclusao de conta precisa desta separacao: o expurgo SQL apaga
 * `media_assets`/`site_plans`, que sao justamente quem guarda o caminho dos
 * binarios. Se o SQL rodar primeiro, os objetos ficam inalcancaveis. Por isso
 * enumeramos antes, removemos depois, e se o SQL falhar nada foi perdido ainda.
 */
export async function collectAllUserStorage(
  client: StorageClientLike,
  userId: string
): Promise<UserStoragePaths> {
  const result: UserStoragePaths = {};
  for (const bucket of USER_BUCKETS) {
    result[bucket] = await collectUserStorage(client.from(bucket), userId);
  }
  return result;
}

/** Falha parcial da purga: objetos que continuaram no bucket e o motivo. */
export interface StoragePurgeFailure {
  bucket: string;
  /** Caminhos que NAO foram confirmados como removidos. */
  paths: string[];
  message: string;
}

/** Resultado da purga: o que saiu, por bucket, e o que ficou para tras. */
export interface StoragePurgeResult {
  removed: { [bucket: string]: number };
  failures: StoragePurgeFailure[];
}

/**
 * Segunda metade da purga: remove os caminhos previamente enumerados.
 *
 * Cada bucket e cada lote falham de forma independente — uma falha em
 * `avatars` nao impede a tentativa em `camera-clips`. O que nao foi confirmado
 * volta em `failures` para a Edge Function registrar (o banco ja foi limpo e o
 * titular perde o acesso, entao ninguem vai poder reenumerar depois).
 */
export async function removeUserStoragePaths(
  client: StorageClientLike,
  paths: UserStoragePaths
): Promise<StoragePurgeResult> {
  const removed: { [bucket: string]: number } = {};
  const failures: StoragePurgeFailure[] = [];
  for (const bucket of USER_BUCKETS) {
    const files = paths[bucket] ?? [];
    if (files.length === 0) {
      removed[bucket] = 0;
      continue;
    }
    const result = await removeInBatchesTolerant(client.from(bucket), files);
    removed[bucket] = result.removed;
    if (result.failed.length > 0) {
      failures.push({ bucket, paths: result.failed, message: result.errors.join('; ') });
    }
  }
  return { removed, failures };
}

export async function purgeAllUserStorage(
  client: StorageClientLike,
  userId: string
): Promise<StoragePurgeResult> {
  return removeUserStoragePaths(client, await collectAllUserStorage(client, userId));
}
