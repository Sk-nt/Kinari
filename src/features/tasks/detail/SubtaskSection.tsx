import {
  ArrowElbowLeftUpIcon as CornerLeftUp,
  PlusIcon as Plus,
  TrashIcon as Trash2,
} from '../../../components/icons';
import { useId, useState, type SubmitEvent } from 'react';
import { statusIdForCompletion } from '../../../domain/completion';
import { sortByOrder } from '../../../domain/order';
import { isTaskDone } from '../../../domain/task';
import type { StatusDef, Task } from '../../../domain/types';
import { cx } from '../../../lib/cx';
import { useRepositories } from '../../../state/repositoriesContext';
import { useTaskPanel } from '../../../state/taskPanel';
import { ProgressBadge } from '../../views/tree/TreeControls';
import { deleteTaskWithUndo, reportActionError, saveTaskPatch } from '../taskActions';

function displayTitle(task: Task): string {
  return task.title === '' ? '無題' : task.title;
}

/** 詳細パネルの「サブタスク」：親へのリンク、子の一覧と進み具合、追加欄 */
export function SubtaskSection({
  task,
  allTasks,
  statuses,
}: {
  task: Task;
  allTasks: readonly Task[];
  statuses: readonly StatusDef[];
}) {
  const repositories = useRepositories();
  const { openTask } = useTaskPanel();
  const headingId = useId();
  const [title, setTitle] = useState('');
  const [adding, setAdding] = useState(false);

  const parent = task.parentId === null ? undefined : allTasks.find((t) => t.id === task.parentId);
  const children = sortByOrder(allTasks.filter((t) => t.parentId === task.id));
  const done = children.filter((child) => isTaskDone(child, statuses)).length;

  function toggle(child: Task) {
    try {
      const statusId = statusIdForCompletion(statuses, !isTaskDone(child, statuses));
      saveTaskPatch(repositories, child.id, { statusId });
    } catch (error: unknown) {
      reportActionError(error, '更新できませんでした。もう一度お試しください');
    }
  }

  /** 入力した名前でサブタスクを作る（空なら何もしない） */
  function add() {
    const trimmed = title.trim();
    if (trimmed === '' || adding) return;
    setAdding(true);
    repositories.tasks
      .create({ title: trimmed, parentId: task.id, projectId: task.projectId })
      .then(() => {
        setTitle('');
      })
      .catch((error: unknown) => {
        reportActionError(error, 'サブタスクを追加できませんでした。もう一度お試しください');
      })
      .finally(() => {
        setAdding(false);
      });
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    add();
  }

  return (
    <section aria-labelledby={headingId} className="space-y-2">
      {parent && (
        <button
          type="button"
          onClick={() => {
            openTask(parent.id);
          }}
          className="inline-flex max-w-full items-center gap-1.5 rounded text-sm text-ink-muted hover:text-ink hover:underline hover:underline-offset-4"
        >
          <CornerLeftUp aria-hidden="true" className="size-4 shrink-0" />
          <span className="truncate">{`親タスク：${displayTitle(parent)}`}</span>
        </button>
      )}
      <div className="flex items-center gap-2">
        <h2 id={headingId} className="text-sm font-medium text-ink">
          サブタスク
        </h2>
        <ProgressBadge progress={children.length > 0 ? { done, total: children.length } : null} />
      </div>
      {children.length > 0 && (
        <ul aria-labelledby={headingId} className="divide-y divide-line/60 border-y border-line/60">
          {children.map((child) => {
            const childDone = isTaskDone(child, statuses);
            const name = displayTitle(child);
            return (
              <li key={child.id} className="group/subtask flex items-center gap-2.5 py-1.5">
                <input
                  type="checkbox"
                  checked={childDone}
                  onChange={() => {
                    toggle(child);
                  }}
                  aria-label={childDone ? `「${name}」を未完了に戻す` : `「${name}」を完了にする`}
                  className="size-4 shrink-0 cursor-pointer accent-ai"
                />
                <button
                  type="button"
                  data-task-opener={child.id}
                  onClick={() => {
                    openTask(child.id);
                  }}
                  className={cx(
                    'min-w-0 flex-1 truncate rounded text-left text-sm hover:underline hover:underline-offset-4',
                    childDone ? 'text-ink-muted line-through' : 'text-ink',
                  )}
                >
                  {name}
                </button>
                <ProgressBadge
                  progress={(() => {
                    const grandchildren = allTasks.filter((t) => t.parentId === child.id);
                    if (grandchildren.length === 0) return null;
                    return {
                      done: grandchildren.filter((t) => isTaskDone(t, statuses)).length,
                      total: grandchildren.length,
                    };
                  })()}
                />
                <button
                  type="button"
                  aria-label={`「${name}」を削除`}
                  title="削除（「元に戻す」で戻せます）"
                  onClick={() => {
                    void deleteTaskWithUndo(repositories, child);
                  }}
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded text-ink-muted opacity-0 group-hover/subtask:opacity-100 hover:bg-paper-sunken hover:text-red-700 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <Plus aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
        <input
          value={title}
          aria-label="サブタスクを追加"
          placeholder="サブタスクを追加（Enter）"
          autoComplete="off"
          onChange={(event) => {
            setTitle(event.target.value);
          }}
          // Enter を押さずに欄の外へ出ても（パネルを閉じても）、入力したものは追加する
          onBlur={add}
          className="min-h-8 min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 text-sm text-ink placeholder:text-ink-muted hover:border-line focus:border-line focus:bg-paper-raised"
        />
        {title.trim() !== '' && (
          <button
            type="submit"
            // 押す前に欄から出て二重に追加しないよう、フォーカスを移さない
            onMouseDown={(event) => {
              event.preventDefault();
            }}
            className="min-h-8 shrink-0 rounded-md bg-ai px-3 text-xs font-medium text-on-ai hover:bg-ai/90"
          >
            追加
          </button>
        )}
      </form>
    </section>
  );
}
