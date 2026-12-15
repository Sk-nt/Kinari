import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { NotebookIcon as Notebook, TrashIcon as Trash2, XIcon as X } from '../../components/icons';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { childFolders, folderPath, noteTitle } from '../../domain/notes';
import { isTaskDone } from '../../domain/task';
import type { Note, NoteFolder, StatusDef, Task } from '../../domain/types';
import { cx } from '../../lib/cx';
import { formatUpdatedAt } from '../../features/notes/format';
import { MarkdownEditor } from '../../features/tasks/detail/MarkdownField';
import { reportActionError } from '../../features/tasks/taskActions';
import { useNoteFolders, useNotes, useStatuses, useTasks } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { useTaskPanel } from '../../state/taskPanel';
import { showToast } from '../../state/toastStore';
import { PageContainer } from './PageContainer';

function taskName(task: Task): string {
  return task.title === '' ? '無題' : task.title;
}

/** フォルダを木の順に並べ、深さを添える（選択肢に字下げして出すため） */
function folderOptions(folders: readonly NoteFolder[]): { folder: NoteFolder; depth: number }[] {
  const result: { folder: NoteFolder; depth: number }[] = [];
  function walk(parentId: string | null, depth: number) {
    for (const folder of childFolders(parentId, folders)) {
      result.push({ folder, depth });
      walk(folder.id, depth + 1);
    }
  }
  walk(null, 0);
  return result;
}

/** ノートを 1 件開いて編集する画面 */
export function NotePage() {
  const { noteId } = useParams();
  const notes = useNotes();
  const folders = useNoteFolders();
  const tasks = useTasks();
  const statuses = useStatuses();

  if ([notes, folders, tasks, statuses].some((s) => s.status === 'error')) {
    return (
      <PageContainer>
        <ErrorState title="ノートを読み込めませんでした" />
      </PageContainer>
    );
  }
  if (
    notes.status !== 'ready' ||
    folders.status !== 'ready' ||
    tasks.status !== 'ready' ||
    statuses.status !== 'ready'
  ) {
    return (
      <PageContainer>
        <LoadingState />
      </PageContainer>
    );
  }

  const note = notes.data.find((n) => n.id === noteId);
  if (!note) {
    return (
      <PageContainer>
        <EmptyState
          icon={<Notebook />}
          title="ノートが見つかりません"
          description="削除された可能性があります。"
          action={<Link to="/notes">すべてのノートへ</Link>}
        />
      </PageContainer>
    );
  }

  return (
    <NoteEditor
      key={note.id}
      note={note}
      folders={folders.data}
      tasks={tasks.data}
      statuses={statuses.data}
    />
  );
}

function NoteEditor({
  note,
  folders,
  tasks,
  statuses,
}: {
  note: Note;
  folders: readonly NoteFolder[];
  tasks: readonly Task[];
  statuses: readonly StatusDef[];
}) {
  const repositories = useRepositories();
  const navigate = useNavigate();
  const location = useLocation();
  const [deleting, setDeleting] = useState(false);
  const path = note.folderId === null ? [] : folderPath(note.folderId, folders);

  function save(patch: Parameters<typeof repositories.notes.update>[1]) {
    repositories.notes.update(note.id, patch).catch((error: unknown) => {
      reportActionError(error, 'ノートを保存できませんでした。もう一度お試しください');
    });
  }

  const focusTitle = (location.state as { focusTitle?: boolean } | null)?.focusTitle === true;

  return (
    <PageContainer>
      <div className="mx-auto max-w-3xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <nav aria-label="ノートの場所" className="text-xs text-ink-muted">
            <ol className="flex flex-wrap items-center gap-1">
              <li className="flex items-center gap-1">
                <Link to="/notes" className="hover:text-ink hover:underline">
                  すべてのノート
                </Link>
              </li>
              {path.map((folder) => (
                <li key={folder.id} className="flex items-center gap-1">
                  <span aria-hidden="true">/</span>
                  <Link
                    to={`/notes/folders/${folder.id}`}
                    className="hover:text-ink hover:underline"
                  >
                    {folder.name}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          <Button
            variant="ghost"
            onClick={() => {
              setDeleting(true);
            }}
          >
            <Trash2 aria-hidden="true" className="size-4" />
            削除
          </Button>
        </div>

        <TitleInput
          note={note}
          autoFocus={focusTitle}
          onSave={(title) => {
            save({ title });
          }}
        />

        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <label className="flex items-center gap-2 text-ink-muted">
            フォルダ
            <select
              value={note.folderId ?? ''}
              onChange={(event) => {
                save({ folderId: event.target.value === '' ? null : event.target.value });
              }}
              className="min-h-8 rounded-md border border-line bg-paper-raised px-2 text-sm text-ink"
            >
              <option value="">フォルダなし</option>
              {folderOptions(folders).map(({ folder, depth }) => (
                <option key={folder.id} value={folder.id}>
                  {`${'　'.repeat(depth)}${folder.name}`}
                </option>
              ))}
            </select>
          </label>
          <span className="text-xs text-ink-muted">{`更新 ${formatUpdatedAt(note.updatedAt)}`}</span>
        </div>

        <div className="mt-6 space-y-8">
          <LinkedTasks
            note={note}
            tasks={tasks}
            statuses={statuses}
            onChange={(taskIds) => {
              save({ taskIds });
            }}
          />
          <MarkdownEditor
            initial={note.body}
            heading="本文"
            minHeightClass="min-h-80"
            onSave={(body) => repositories.notes.update(note.id, { body })}
          />
        </div>
      </div>

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`ノート「${noteTitle(note)}」を削除`}
        description="ノートを削除します。紐づけたタスクは残ります。この操作は元に戻せません。"
        confirmLabel="削除する"
        danger
        onConfirm={async () => {
          await repositories.notes.remove(note.id);
          showToast({ message: `ノート「${noteTitle(note)}」を削除しました` });
          void navigate(note.folderId === null ? '/notes' : `/notes/folders/${note.folderId}`);
        }}
      />
    </PageContainer>
  );
}

/** タイトル：Enter か、欄の外へ出たときに保存する */
function TitleInput({
  note,
  autoFocus,
  onSave,
}: {
  note: Note;
  autoFocus: boolean;
  onSave: (title: string) => void;
}) {
  const [draft, setDraft] = useState(note.title);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  function commit() {
    const next = draft.trim();
    if (next !== note.title) onSave(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  return (
    <>
      {/* 画面の見出し（読み上げ用）。見た目はタイトルの入力欄が兼ねる */}
      <h1 className="sr-only">{note.title.trim() === '' ? '無題のノート' : note.title}</h1>
      <input
        ref={ref}
        value={draft}
        placeholder="無題のノート"
        aria-label="ノートのタイトル"
        onChange={(event) => {
          setDraft(event.target.value);
        }}
        onBlur={commit}
        onKeyDown={handleKeyDown}
        className="w-full rounded-md border border-transparent bg-transparent px-1 py-1 text-2xl font-semibold text-ink placeholder:text-ink-muted/60 hover:border-line focus:border-line focus:bg-paper-raised"
      />
    </>
  );
}

/** 関連タスク：紐づけたタスクの一覧と、名前で探して紐づける欄 */
function LinkedTasks({
  note,
  tasks,
  statuses,
  onChange,
}: {
  note: Note;
  tasks: readonly Task[];
  statuses: readonly StatusDef[];
  onChange: (taskIds: string[]) => void;
}) {
  const { openTask } = useTaskPanel();
  const [query, setQuery] = useState('');
  const linked = note.taskIds
    .map((id) => tasks.find((task) => task.id === id))
    .filter((task): task is Task => task !== undefined);
  const keyword = query.trim().toLowerCase();
  const candidates =
    keyword === ''
      ? []
      : tasks
          .filter((task) => !note.taskIds.includes(task.id))
          .filter((task) => task.title.toLowerCase().includes(keyword))
          .slice(0, 8);

  return (
    <section aria-labelledby="note-linked-tasks" className="space-y-2">
      <h2 id="note-linked-tasks" className="text-sm font-medium text-ink">
        関連タスク
      </h2>
      {linked.length > 0 && (
        <ul aria-label="関連タスク" className="divide-y divide-line/60 border-y border-line/60">
          {linked.map((task) => {
            const done = isTaskDone(task, statuses);
            return (
              <li key={task.id} className="flex items-center gap-2 py-1.5">
                <button
                  type="button"
                  data-task-opener={task.id}
                  onClick={() => {
                    openTask(task.id);
                  }}
                  className={cx(
                    'min-w-0 flex-1 truncate rounded text-left text-sm hover:underline hover:underline-offset-4',
                    done ? 'text-ink-muted line-through' : 'text-ink',
                  )}
                >
                  {taskName(task)}
                </button>
                <Button
                  variant="ghost"
                  aria-label={`「${taskName(task)}」の紐づけを外す`}
                  className="shrink-0 px-2"
                  onClick={() => {
                    onChange(note.taskIds.filter((id) => id !== task.id));
                  }}
                >
                  <X aria-hidden="true" className="size-4" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="relative">
        <input
          type="search"
          value={query}
          aria-label="紐づけるタスクを探す"
          placeholder="タスクの名前で探して紐づける"
          autoComplete="off"
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          className="min-h-8 w-full rounded-md border border-line bg-paper-raised px-2 text-sm text-ink placeholder:text-ink-muted"
        />
        {keyword !== '' && (
          <ul
            aria-label="紐づけられるタスク"
            className="mt-1 divide-y divide-line/60 rounded-md border border-line bg-paper-raised"
          >
            {candidates.length === 0 ? (
              <li className="px-2 py-2 text-xs text-ink-muted">見つかりませんでした</li>
            ) : (
              candidates.map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange([...note.taskIds, task.id]);
                      setQuery('');
                    }}
                    className="block w-full truncate px-2 py-1.5 text-left text-sm text-ink hover:bg-paper-sunken"
                  >
                    {`「${taskName(task)}」を紐づける`}
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
    </section>
  );
}
