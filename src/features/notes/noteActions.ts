import type { NavigateFunction } from 'react-router';
import type { Repositories } from '../../data/repositories';
import type { ID } from '../../domain/types';
import { reportActionError } from '../tasks/taskActions';

/** 新しいノートを作って開く（フォルダや紐づけるタスク、ページにするときは親のノートを指定できる） */
export function createNoteAndOpen(
  repositories: Repositories,
  navigate: NavigateFunction,
  input: { folderId?: ID | null; taskIds?: ID[]; parentId?: ID | null } = {},
): void {
  repositories.notes
    .create({
      folderId: input.folderId ?? null,
      taskIds: input.taskIds ?? [],
      parentId: input.parentId ?? null,
    })
    .then((note) => navigate(`/notes/${note.id}`, { state: { focusTitle: true } }))
    .catch((error: unknown) => {
      reportActionError(error, 'ノートを作れませんでした。もう一度お試しください');
    });
}
