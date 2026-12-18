import { format } from 'date-fns';
import {
  ArrowCounterClockwiseIcon as RotateCcw,
  TrashIcon as Trash2,
} from '../../components/icons';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ErrorState, LoadingState } from '../../components/ui/States';
import {
  TRASH_RETENTION_DAYS,
  daysUntilPurge,
  groupTrash,
  type TrashEntry,
} from '../../domain/trash';
import { useNow } from '../../state/clock';
import { useDeletedNotes, useDeletedTasks, useNotes } from '../../state/liveData';
import { noteTitle } from '../../domain/notes';
import type { Note } from '../../domain/types';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast } from '../../state/toastStore';
import { reportActionError } from '../tasks/taskActions';

function titleOf(entry: TrashEntry): string {
  return entry.task.title === '' ? '無題' : entry.task.title;
}

/** ゴミ箱のノート 1 件分（一緒に入ったページはまとめる） */
interface NoteTrashEntry {
  note: Note;
  /** 一緒にゴミ箱に入ったページの数 */
  pages: number;
  /** ページだけを消したとき、その親のノートの名前 */
  parentTitle: string | null;
}

/**
 * ゴミ箱のノートを、1 行ずつの項目にまとめる。親のノートと一緒に入ったページは親の行に含め、
 * ページだけを消したものは「○○ のページ」として 1 行にする
 */
function groupNoteTrash(
  deleted: readonly Note[],
  live: ReadonlyMap<string, Note>,
): NoteTrashEntry[] {
  const byId = new Map(deleted.map((note) => [note.id, note]));
  const entries: NoteTrashEntry[] = [];
  for (const note of deleted) {
    const parent = note.parentId == null ? undefined : byId.get(note.parentId);
    // 親と一緒に入ったページは、親の行に入れる
    if (parent && parent.deletedAt === note.deletedAt) continue;
    const pages = deleted.filter(
      (page) => page.parentId === note.id && page.deletedAt === note.deletedAt,
    ).length;
    const parentNote = note.parentId == null ? undefined : (parent ?? live.get(note.parentId));
    entries.push({ note, pages, parentTitle: parentNote ? noteTitle(parentNote) : null });
  }
  return entries;
}

/** ゴミ箱の一覧。元に戻すか、完全に削除できる */
export function TrashSettings() {
  const repositories = useRepositories();
  const deleted = useDeletedTasks();
  const deletedNotes = useDeletedNotes();
  // ページだけを消したときの、親のノートの名前に使う
  const liveNotes = useNotes();
  const now = useNow();
  const [purging, setPurging] = useState<TrashEntry | null>(null);
  const [purgingNote, setPurgingNote] = useState<NoteTrashEntry | null>(null);
  const [emptying, setEmptying] = useState(false);

  if (deleted.status === 'loading' || deletedNotes.status === 'loading') return <LoadingState />;
  if (deleted.status === 'error' || deletedNotes.status === 'error') {
    return <ErrorState title="ゴミ箱を読み込めませんでした" />;
  }

  const entries = groupTrash(deleted.data);
  const noteEntries = groupNoteTrash(
    deletedNotes.data,
    new Map(liveNotes.status === 'ready' ? liveNotes.data.map((note) => [note.id, note]) : []),
  );

  function restoreNote(entry: NoteTrashEntry) {
    repositories.notes
      .restoreDeleted([entry.note.id])
      .then(() => {
        showToast({ message: `「${noteTitle(entry.note)}」を元に戻しました` });
      })
      .catch((error: unknown) => {
        reportActionError(error, '元に戻せませんでした。もう一度お試しください');
      });
  }

  function restore(entry: TrashEntry) {
    repositories.tasks
      .restore([entry.task.id, ...entry.descendantIds])
      .then(() => {
        showToast({ message: `「${titleOf(entry)}」を元に戻しました` });
      })
      .catch((error: unknown) => {
        reportActionError(error, '元に戻せませんでした。もう一度お試しください');
      });
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">
          削除したタスク・ノートは {String(TRASH_RETENTION_DAYS)}{' '}
          日間ここに残り、その後自動で完全に削除されます。
        </p>
        {entries.length + noteEntries.length > 0 && (
          <Button
            variant="ghost"
            className="hover:text-red-700"
            onClick={() => {
              setEmptying(true);
            }}
          >
            <Trash2 aria-hidden="true" className="size-4" />
            ゴミ箱を空にする
          </Button>
        )}
      </div>
      {entries.length + noteEntries.length === 0 && (
        <p className="text-sm text-ink-muted">ゴミ箱は空です。</p>
      )}
      {entries.length > 0 && (
        <>
          <h3 className="mt-4 mb-1 text-xs font-semibold text-ink">タスク</h3>
          <ul aria-label="ゴミ箱のタスク" className="divide-y divide-line border-y border-line">
            {entries.map((entry) => {
              const title = titleOf(entry);
              const deletedAt = entry.task.deletedAt ?? '';
              const subtasks = entry.descendantIds.length;
              return (
                <li
                  key={entry.task.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2"
                >
                  <div className="min-w-40 flex-1">
                    <p className="text-sm text-ink">
                      {title}
                      {subtasks > 0 && (
                        <span className="ml-2 text-xs text-ink-muted">
                          サブタスク {String(subtasks)} 件を含む
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {format(new Date(deletedAt), 'M月d日 H:mm')} に削除・あと{' '}
                      {String(daysUntilPurge(deletedAt, now))} 日で完全に削除
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    aria-label={`「${title}」を元に戻す`}
                    onClick={() => {
                      restore(entry);
                    }}
                  >
                    <RotateCcw aria-hidden="true" className="size-4" />
                    元に戻す
                  </Button>
                  <Button
                    variant="ghost"
                    className="hover:text-red-700"
                    aria-label={`「${title}」を完全に削除`}
                    onClick={() => {
                      setPurging(entry);
                    }}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                    完全に削除
                  </Button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {noteEntries.length > 0 && (
        <>
          <h3 className="mt-6 mb-1 text-xs font-semibold text-ink">ノート</h3>
          <ul aria-label="ゴミ箱のノート" className="divide-y divide-line border-y border-line">
            {noteEntries.map((entry) => {
              const title = noteTitle(entry.note);
              const deletedAt = entry.note.deletedAt ?? '';
              return (
                <li
                  key={entry.note.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2"
                >
                  <div className="min-w-40 flex-1">
                    <p className="text-sm text-ink">
                      {title}
                      {entry.parentTitle !== null && (
                        <span className="ml-2 text-xs text-ink-muted">
                          {`「${entry.parentTitle}」のページ`}
                        </span>
                      )}
                      {entry.pages > 0 && (
                        <span className="ml-2 text-xs text-ink-muted">
                          ページ {String(entry.pages)} 件を含む
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {format(new Date(deletedAt), 'M月d日 H:mm')} に削除・あと{' '}
                      {String(daysUntilPurge(deletedAt, now))} 日で完全に削除
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    aria-label={`「${title}」を元に戻す`}
                    onClick={() => {
                      restoreNote(entry);
                    }}
                  >
                    <RotateCcw aria-hidden="true" className="size-4" />
                    元に戻す
                  </Button>
                  <Button
                    variant="ghost"
                    className="hover:text-red-700"
                    aria-label={`「${title}」を完全に削除`}
                    onClick={() => {
                      setPurgingNote(entry);
                    }}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                    完全に削除
                  </Button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <ConfirmDialog
        open={purgingNote !== null}
        onOpenChange={(open) => {
          if (!open) setPurgingNote(null);
        }}
        title="完全に削除"
        description={
          purgingNote
            ? `ノート「${noteTitle(purgingNote.note)}」${purgingNote.pages > 0 ? `とページ ${String(purgingNote.pages)} 件` : ''}を、写真・PDF ごと完全に削除します。この操作は元に戻せません。`
            : ''
        }
        confirmLabel="完全に削除する"
        danger
        onConfirm={async () => {
          if (!purgingNote) return;
          await repositories.notes.purge([purgingNote.note.id]);
          showToast({ message: `「${noteTitle(purgingNote.note)}」を完全に削除しました` });
        }}
      />
      <ConfirmDialog
        open={purging !== null}
        onOpenChange={(open) => {
          if (!open) setPurging(null);
        }}
        title="完全に削除"
        description={
          purging
            ? `「${titleOf(purging)}」${purging.descendantIds.length > 0 ? `とサブタスク ${String(purging.descendantIds.length)} 件` : ''}を完全に削除します。この操作は元に戻せません。`
            : ''
        }
        confirmLabel="完全に削除する"
        danger
        onConfirm={async () => {
          if (!purging) return;
          await repositories.tasks.purge([purging.task.id]);
          showToast({ message: `「${titleOf(purging)}」を完全に削除しました` });
        }}
      />
      <ConfirmDialog
        open={emptying}
        onOpenChange={setEmptying}
        title="ゴミ箱を空にする"
        description={`ゴミ箱の${[
          deleted.data.length > 0 ? `タスク ${String(deleted.data.length)} 件` : '',
          deletedNotes.data.length > 0 ? `ノート ${String(deletedNotes.data.length)} 件` : '',
        ]
          .filter((part) => part !== '')
          .join('と')}をすべて完全に削除します。この操作は元に戻せません。`}
        confirmLabel="空にする"
        danger
        onConfirm={async () => {
          const tasks = await repositories.tasks.purge(deleted.data.map((task) => task.id));
          const notes = await repositories.notes.purge(deletedNotes.data.map((note) => note.id));
          showToast({
            message: `${[
              tasks > 0 ? `${String(tasks)} 件のタスク` : '',
              notes > 0 ? `${String(notes)} 件のノート` : '',
            ]
              .filter((part) => part !== '')
              .join('と')}を完全に削除しました`,
          });
        }}
      />
    </div>
  );
}
