// O setup do Vitest usa o Blob do jsdom; o structured clone do
// fake-indexeddb reconstrói o blob na classe nativa do Node. Para que o
// registro real (Blob do navegador) seja testado, o Blob/File do Node é
// exposto antes de criar o banco, e cada teste abre uma IDBFactory nova
// (o módulo guarda a conexão em cache).
import { describe, it, expect, beforeEach, vi } from 'vitest';
import 'fake-indexeddb/auto';

describe('offlineStorage (N-083)', () => {
  let mod: typeof import('./offlineStorage');

  beforeEach(async () => {
    vi.resetModules();
    const nodeBuffer = await import('node:buffer');
    vi.stubGlobal('Blob', nodeBuffer.Blob);
    vi.stubGlobal('File', nodeBuffer.File);
    const { IDBFactory } = await import('fake-indexeddb');
    vi.stubGlobal('indexedDB', new IDBFactory());
    mod = await import('./offlineStorage');
  });

  const clip = (id: string, createdAt = 2) => ({
    id,
    cameraId: 'cam-1',
    cameraName: 'Portaria',
    userId: 'user-1',
    startTime: '2026-12-07T10:00:00.000Z',
    endTime: '2026-12-07T10:01:00.000Z',
    duration: 60,
    mimeType: 'video/webm',
    blob: new Blob(['video'], { type: 'video/webm' }),
    createdAt,
    attempts: 0,
  });

  it('o banco tem o store de clips (upgrade v3)', async () => {
    const db = await mod.initOfflineDB();
    expect(Array.from(db.objectStoreNames)).toContain('offlineClips');
  });

  it('persiste o blob do clip no dispositivo', async () => {
    await mod.saveOfflineClip(clip('a'));
    const lista = await mod.listOfflineClips();
    expect(lista).toHaveLength(1);
    expect(lista[0].blob.size).toBe(5);
  });

  it('lista do mais recente para o mais antigo', async () => {
    await mod.saveOfflineClip(clip('antigo', 1));
    await mod.saveOfflineClip(clip('novo', 2));
    const ids = (await mod.listOfflineClips()).map((c) => c.id);
    expect(ids).toEqual(['novo', 'antigo']);
  });

  it('filtra por usuario', async () => {
    await mod.saveOfflineClip(clip('meu'));
    await mod.saveOfflineClip({ ...clip('outro'), userId: 'user-2' });
    const meus = await mod.listOfflineClips('user-1');
    expect(meus.map((c) => c.id)).toEqual(['meu']);
    expect(await mod.listOfflineClips()).toHaveLength(2);
  });

  it('registra a falha de reenvio e remove o clip quando sobe', async () => {
    await mod.saveOfflineClip(clip('retry'));
    await mod.markOfflineClipAttempt('retry', 'Sem conexao');
    const [pendente] = await mod.listOfflineClips();
    expect(pendente.attempts).toBe(1);
    expect(pendente.lastError).toBe('Sem conexao');
    expect(pendente.blob).toBeInstanceOf(Blob);

    await mod.deleteOfflineClip('retry');
    expect(await mod.listOfflineClips()).toHaveLength(0);
  });
});
