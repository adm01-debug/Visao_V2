/**
 * VISÃO — `registered_persons` (tabela) -> `Person` (tipo do front).
 *
 * `PersonCardCompact` ficou pronto sem chamador porque a lista de pessoas vive
 * em `registered_persons`, com nomes de coluna diferentes do tipo `Person`.
 */
import type { ListType, Person, PersonStatus } from '@/types/faceRecognition';

const LIST_TYPES: ReadonlySet<string> = new Set<ListType>([
  'whitelist',
  'blacklist',
  'vip',
  'employee',
  'visitor',
  'contractor',
  'unknown',
]);

export interface RegisteredPersonRow {
  id: string;
  name: string;
  photo_url?: string | null;
  list_type?: string | null;
  department?: string | null;
  is_active?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export function personFromRegistered(row: RegisteredPersonRow): Person {
  const lista = row.list_type ?? '';
  const status: PersonStatus = row.is_active === false ? 'blocked' : 'active';
  return {
    id: row.id,
    name: row.name,
    photoUrl: row.photo_url ?? undefined,
    company: row.department ?? undefined,
    listType: (LIST_TYPES.has(lista) ? lista : 'unknown') as ListType,
    status,
    trainingPhotos: [],
    recognitionCount: 0,
    createdAt: row.created_at ? new Date(row.created_at) : new Date(0),
    updatedAt: row.updated_at ? new Date(row.updated_at) : new Date(0),
  };
}
