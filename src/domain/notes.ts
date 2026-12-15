import { sortByOrder } from './order';
import type { ID, Note, NoteFolder } from './types';

/** 一覧や見出しに出すノートの名前（タイトルが空なら「無題のノート」） */
export function noteTitle(note: Note): string {
  return note.title.trim() === '' ? '無題のノート' : note.title;
}

/** そのフォルダの中にある、すべてのフォルダの ID（孫以下も含む。自分は含まない） */
export function folderDescendantIds(id: ID, folders: readonly NoteFolder[]): ID[] {
  const result: ID[] = [];
  const queue = [id];
  const seen = new Set<ID>([id]);
  while (queue.length > 0) {
    const current = queue.shift();
    for (const folder of folders) {
      if (folder.parentId === current && !seen.has(folder.id)) {
        seen.add(folder.id);
        result.push(folder.id);
        queue.push(folder.id);
      }
    }
  }
  return result;
}

/** 最上位からそのフォルダまでのフォルダ（パンくずに使う）。見つからなければ空 */
export function folderPath(id: ID, folders: readonly NoteFolder[]): NoteFolder[] {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const path: NoteFolder[] = [];
  const seen = new Set<ID>();
  let current = byId.get(id);
  while (current !== undefined && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    current = current.parentId === null ? undefined : byId.get(current.parentId);
  }
  return path;
}

/** すぐ下のフォルダ（並び順）。parentId が null なら最上位のフォルダ */
export function childFolders(parentId: ID | null, folders: readonly NoteFolder[]): NoteFolder[] {
  return sortByOrder(folders.filter((folder) => folder.parentId === parentId));
}

/** 更新が新しい順 */
export function sortNotes(notes: readonly Note[]): Note[] {
  return [...notes].sort((a, b) =>
    a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0,
  );
}

/** そのタスクを紐づけたノート（更新が新しい順） */
export function notesForTask(notes: readonly Note[], taskId: ID): Note[] {
  return sortNotes(notes.filter((note) => note.taskIds.includes(taskId)));
}
