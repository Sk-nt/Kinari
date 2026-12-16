import { DomainError } from '../../domain/errors';
import { folderDescendantIds, sortNotes } from '../../domain/notes';
import { nextOrder, sortByOrder } from '../../domain/order';
import type { Note, NoteFolder } from '../../domain/types';
import { requireName } from '../../domain/validation';
import { mergeDefined } from '../../lib/object';
import type { NoteFolderRepository, NoteRepository } from '../repositories';
import type { KinariDB } from './db';
import { subscribeQuery, timestamp, type RepositoryDeps } from './shared';

/** 同じタスクを 2 回紐づけないよう、重複を除く */
function uniqueIds(ids: readonly string[]): string[] {
  return [...new Set(ids)];
}

export function createNoteRepository(db: KinariDB, deps: RepositoryDeps): NoteRepository {
  async function list(): Promise<Note[]> {
    return sortNotes(await db.notes.toArray());
  }

  return {
    list,

    get(id) {
      return db.notes.get(id);
    },

    async create(input) {
      const now = timestamp(deps);
      const note: Note = {
        id: deps.createId(),
        title: input.title?.trim() ?? '',
        body: input.body ?? '',
        folderId: input.folderId ?? null,
        taskIds: uniqueIds(input.taskIds ?? []),
        createdAt: now,
        updatedAt: now,
      };
      await db.notes.add(note);
      return note;
    },

    update(id, patch) {
      return db.transaction('rw', db.notes, async () => {
        const current = await db.notes.get(id);
        if (!current) throw new DomainError('not-found', 'ノートが見つかりません');
        const next = mergeDefined<Note>(current, patch);
        if (patch.taskIds !== undefined) next.taskIds = uniqueIds(patch.taskIds);
        next.updatedAt = timestamp(deps);
        await db.notes.put(next);
        return next;
      });
    },

    async remove(id) {
      await db.notes.delete(id);
    },

    async restore(notes) {
      await db.notes.bulkPut([...notes]);
    },

    subscribe(listener, onError) {
      return subscribeQuery(list, listener, onError);
    },
  };
}

export function createNoteFolderRepository(
  db: KinariDB,
  deps: RepositoryDeps,
): NoteFolderRepository {
  async function list(): Promise<NoteFolder[]> {
    return sortByOrder(await db.noteFolders.toArray());
  }

  return {
    list,

    create(input) {
      return db.transaction('rw', db.noteFolders, async () => {
        const folders = await db.noteFolders.toArray();
        if (input.parentId !== null && !folders.some((f) => f.id === input.parentId)) {
          throw new DomainError('not-found', '親のフォルダが見つかりません');
        }
        const now = timestamp(deps);
        const folder: NoteFolder = {
          id: deps.createId(),
          name: requireName(input.name),
          parentId: input.parentId,
          order: nextOrder(folders.filter((f) => f.parentId === input.parentId)),
          createdAt: now,
          updatedAt: now,
        };
        await db.noteFolders.add(folder);
        return folder;
      });
    },

    update(id, patch) {
      return db.transaction('rw', db.noteFolders, async () => {
        const current = await db.noteFolders.get(id);
        if (!current) throw new DomainError('not-found', 'フォルダが見つかりません');
        const next = mergeDefined<NoteFolder>(current, patch);
        if (patch.name !== undefined) next.name = requireName(patch.name);
        next.updatedAt = timestamp(deps);
        await db.noteFolders.put(next);
        return next;
      });
    },

    remove(id) {
      return db.transaction('rw', db.noteFolders, db.notes, async () => {
        const folders = await db.noteFolders.toArray();
        const target = folders.find((f) => f.id === id);
        if (!target) return;
        const removed = [id, ...folderDescendantIds(id, folders)];
        // 中のノートは消さずに、消したフォルダの親へ移す
        await db.notes.where('folderId').anyOf(removed).modify({ folderId: target.parentId });
        await db.noteFolders.bulkDelete(removed);
      });
    },

    subscribe(listener, onError) {
      return subscribeQuery(list, listener, onError);
    },
  };
}
