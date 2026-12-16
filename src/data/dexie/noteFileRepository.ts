import type { NoteFile } from '../../domain/types';
import type { NoteFileRepository, StoredNoteFile } from '../repositories';
import type { KinariDB } from './db';
import { subscribeQuery, timestamp, type RepositoryDeps } from './shared';

/** ノートの写真・PDF。同期する noteFiles と、この端末だけの localNoteFiles の 2 つの表に分けて置く */
export function createNoteFileRepository(db: KinariDB, deps: RepositoryDeps): NoteFileRepository {
  async function get(id: string): Promise<StoredNoteFile | undefined> {
    const synced = await db.noteFiles.get(id);
    if (synced) return { file: synced, local: false };
    const local = await db.localNoteFiles.get(id);
    return local ? { file: local, local: true } : undefined;
  }

  return {
    async add(noteId, input, local) {
      const now = timestamp(deps);
      const file: NoteFile = {
        id: deps.createId(),
        noteId,
        name: input.name,
        mime: input.mime,
        size: input.size,
        width: input.width,
        height: input.height,
        dataUrl: input.dataUrl,
        createdAt: now,
        updatedAt: now,
      };
      await (local ? db.localNoteFiles : db.noteFiles).add(file);
      return file;
    },

    get,

    subscribeOne(id, listener, onError) {
      return subscribeQuery(() => get(id), listener, onError);
    },
  };
}
