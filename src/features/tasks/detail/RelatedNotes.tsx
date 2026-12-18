import { Link, useNavigate } from 'react-router';
import { NoteIcon as Notebook, PlusIcon as Plus } from '../../../components/icons';
import { noteTitle, notesForTask, sortNotes } from '../../../domain/notes';
import type { Task } from '../../../domain/types';
import { useNotes } from '../../../state/liveData';
import { useRepositories } from '../../../state/repositoriesContext';
import { createNoteAndOpen } from '../../notes/noteActions';
import { reportActionError } from '../taskActions';

/**
 * 詳細パネルの「関連ノート」：このタスクを紐づけたノートと、紐づけ・新規作成。
 * readOnly（見るだけの表示。2026-12-18）では、紐づけたノートがあるときだけ一覧を出す
 */
export function RelatedNotes({ task, readOnly = false }: { task: Task; readOnly?: boolean }) {
  const notes = useNotes();
  const repositories = useRepositories();
  const navigate = useNavigate();
  const all = notes.status === 'ready' ? notes.data : [];
  const related = notesForTask(all, task.id);
  const others = sortNotes(all.filter((note) => !note.taskIds.includes(task.id)));

  function link(noteId: string) {
    const note = all.find((n) => n.id === noteId);
    if (!note) return;
    repositories.notes
      .update(note.id, { taskIds: [...note.taskIds, task.id] })
      .catch((error: unknown) => {
        reportActionError(error, 'ノートを紐づけられませんでした。もう一度お試しください');
      });
  }

  if (readOnly && related.length === 0) return null;

  return (
    <section aria-labelledby="task-related-notes" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h2 id="task-related-notes" className="text-sm font-medium text-ink">
          関連ノート
        </h2>
        {!readOnly && (
          <button
            type="button"
            onClick={() => {
              createNoteAndOpen(repositories, navigate, { taskIds: [task.id] });
            }}
            className="inline-flex min-h-7 items-center gap-1 rounded-md px-2 text-xs text-ink-muted hover:bg-paper-sunken hover:text-ink"
          >
            <Plus aria-hidden="true" className="size-4" />
            ノートを作る
          </button>
        )}
      </div>
      {related.length > 0 && (
        <ul aria-label="関連ノート" className="space-y-0.5">
          {related.map((note) => (
            <li key={note.id}>
              <Link
                to={`/notes/${note.id}`}
                className="flex min-h-8 items-center gap-2 rounded px-1 text-sm text-ink hover:bg-paper-sunken"
              >
                <Notebook aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
                <span className="truncate">{noteTitle(note)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!readOnly && others.length > 0 && (
        <select
          value=""
          aria-label="ノートを紐づける"
          onChange={(event) => {
            if (event.target.value !== '') link(event.target.value);
          }}
          className="min-h-8 w-full rounded-md border border-line bg-paper-raised px-2 text-sm text-ink-muted"
        >
          <option value="">既存のノートを紐づける…</option>
          {others.map((note) => (
            <option key={note.id} value={note.id}>
              {noteTitle(note)}
            </option>
          ))}
        </select>
      )}
    </section>
  );
}
