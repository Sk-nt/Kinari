import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { memo } from 'react';
import { selectTask, useTaskSelected } from '../../../state/taskSelection';
import {
  CalendarDotsIcon as CalendarDays,
  CaretRightIcon as ChevronRight,
} from '../../../components/icons';
import { ColorBadge } from '../../../components/ColorBadge';
import { isOverdue, statusIdForCompletion } from '../../../domain/completion';
import { isTaskDone } from '../../../domain/task';
import { taskColor } from '../../../domain/taskColor';
import type { StatusDef, Tag, Task } from '../../../domain/types';
import { COLOR_STYLES } from '../../../lib/colors';
import { cx } from '../../../lib/cx';
import { formatDue } from '../../../lib/date';
import { PRIORITY_COLORS, PRIORITY_LABELS } from '../../tasks/labels';
import { reportActionError, saveTaskPatch, setTaskDone } from '../../tasks/taskActions';
import { RecurrenceBadge } from '../../tasks/RecurrenceBadge';
import { TaskContextMenu } from '../../tasks/TaskContextMenu';
import { useRepositories } from '../../../state/repositoriesContext';
import { toggleCollapsed, useCollapsedIds } from '../../../state/collapsedTasks';
import { ProgressBadge } from '../tree/TreeControls';

interface CardContentProps {
  task: Task;
  statuses: readonly StatusDef[];
  tags: readonly Tag[];
  now: Date;
}

function displayTitle(task: Task): string {
  return task.title === '' ? '無題' : task.title;
}

/**
 * カードの中身（ドラッグ中に指先に表示するカードでも使う）。
 * ドラッグ中はカードが動くたびに描き直されるので、受け取るものが変わらなければ中身は描き直さない
 */
const CardBody = memo(function CardBody({ task, statuses, tags, now }: CardContentProps) {
  const done = isTaskDone(task, statuses);
  const overdue = isOverdue(task, statuses, now);
  const assigned = task.tagIds
    .map((id) => tags.find((tag) => tag.id === id))
    .filter((tag): tag is Tag => tag !== undefined);

  return (
    <div className="min-w-0 flex-1 space-y-2">
      <p
        className={cx(
          'flex items-start gap-1.5 text-sm leading-snug break-words',
          done ? 'text-ink-muted line-through' : 'text-ink',
          task.title === '' && 'text-ink-muted italic',
        )}
      >
        {/* タスクの色（タイムライン・カレンダーの帯と同じ色）。名前はタイトルのままにするので見た目だけ */}
        <span
          aria-hidden="true"
          className={cx(
            // 色を選ぶ画面と同じ色。薄い色でも見えるよう細い縁を付ける
            'mt-1 size-2.5 shrink-0 rounded-full ring-1 ring-ink/20',
            COLOR_STYLES[taskColor(task)].bar,
          )}
        />
        <span className="min-w-0">{displayTitle(task)}</span>
      </p>
      {((task.inbox && !done) ||
        task.dueDate !== null ||
        task.recurrence !== null ||
        task.priority !== null ||
        assigned.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {task.inbox && !done && (
            // カードの名前（読み上げ・テスト）はタイトルのままにしたいので、印は見た目だけにする
            <span
              aria-hidden="true"
              className="rounded bg-ai-soft px-1.5 py-0.5 text-[11px] text-ai"
            >
              未分類
            </span>
          )}
          {task.dueDate !== null && (
            <span
              className={cx(
                'inline-flex items-center gap-1 text-xs',
                overdue ? 'font-medium text-red-700' : 'text-ink-muted',
              )}
            >
              <CalendarDays aria-hidden="true" className="size-4" />
              {formatDue(task.dueDate, task.dueTime, now)}
              {overdue && <span className="sr-only">（期限切れ）</span>}
            </span>
          )}
          <RecurrenceBadge recurrence={task.recurrence} />
          {task.priority !== null && (
            <ColorBadge color={PRIORITY_COLORS[task.priority]}>
              {`優先度：${PRIORITY_LABELS[task.priority]}`}
            </ColorBadge>
          )}
          {assigned.map((tag) => (
            <span
              key={tag.id}
              className={cx(
                'rounded px-1.5 py-0.5 text-xs font-medium',
                COLOR_STYLES[tag.color].chip,
              )}
            >
              {tag.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
});

const cardClass = 'flex rounded-lg bg-paper-raised p-2.5 shadow-sm ring-1 ring-line/80';

/** チェックボックスの列。押す所（16px）の周りに、ほかの押せる所と重ならない 24px の範囲を取る */
const CHECK_COLUMN_CLASS = 'flex w-9 shrink-0 justify-center pt-3';

/**
 * カードの左上の完了のチェックボックス。カードを持ち上げる・開く操作とは別にする
 * （押しても、ドラッグやダブルクリックで詳細を開く動きにならないように）
 */
export function DoneCheckbox({ task, statuses }: { task: Task; statuses: readonly StatusDef[] }) {
  const repositories = useRepositories();
  const done = isTaskDone(task, statuses);
  const name = displayTitle(task);
  return (
    <input
      type="checkbox"
      checked={done}
      onChange={(event) => {
        setTaskDone(repositories, task, statuses, event.target.checked);
      }}
      onPointerDown={(event) => {
        event.stopPropagation();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
      }}
      onDoubleClick={(event) => {
        event.stopPropagation();
      }}
      aria-label={done ? `「${name}」を未完了に戻す` : `「${name}」を完了にする`}
      className="size-4 cursor-pointer accent-ai"
    />
  );
}

/**
 * カードの下に付く、サブタスクの一覧。ボードではサブタスクを別のカードにせず、親のカードの中にまとめる。
 * 開いているか（折りたたみ）はリスト表示と共通で、この端末に保存する
 */
function SubtaskList({
  parent,
  subtasks,
  statuses,
  onOpen,
}: {
  parent: Task;
  subtasks: readonly Task[];
  statuses: readonly StatusDef[];
  onOpen: (id: string) => void;
}) {
  const repositories = useRepositories();
  const collapsed = useCollapsedIds().includes(parent.id);
  const done = subtasks.filter((task) => isTaskDone(task, statuses)).length;
  const listId = `board-subtasks-${parent.id}`;

  function toggleDone(task: Task) {
    try {
      const statusId = statusIdForCompletion(statuses, !isTaskDone(task, statuses));
      saveTaskPatch(repositories, task.id, { statusId });
    } catch (error: unknown) {
      reportActionError(error, '更新できませんでした。もう一度お試しください');
    }
  }

  return (
    // カードのドラッグや Enter（詳細を開く）が、ここでの操作に反応しないようにする
    <div
      className="border-t border-line/70 px-1.5 pt-1 pb-1.5"
      onKeyDown={(event) => {
        event.stopPropagation();
      }}
    >
      <button
        type="button"
        aria-expanded={!collapsed}
        aria-controls={listId}
        aria-label={`「${displayTitle(parent)}」のサブタスク`}
        onClick={() => {
          toggleCollapsed(parent.id);
        }}
        className="flex min-h-7 w-full items-center gap-1 rounded px-1 text-xs text-ink-muted hover:bg-paper-sunken hover:text-ink"
      >
        <ChevronRight
          aria-hidden="true"
          className={cx('size-4 shrink-0 transition-transform', !collapsed && 'rotate-90')}
        />
        <span>サブタスク</span>
        <ProgressBadge progress={{ done, total: subtasks.length }} />
      </button>
      {!collapsed && (
        <ul id={listId} aria-label={`「${displayTitle(parent)}」のサブタスク`} className="mt-0.5">
          {subtasks.map((task) => {
            const taskDone = isTaskDone(task, statuses);
            const name = displayTitle(task);
            return (
              // サブタスクの行は、親のカードとは別に自分の右クリックメニューを持つ
              // （内側のメニューが先に開くので、親のメニューは開かない）
              <TaskContextMenu key={task.id} task={task}>
                <li className="flex items-center gap-2 px-1 py-0.5">
                  <input
                    type="checkbox"
                    checked={taskDone}
                    onChange={() => {
                      toggleDone(task);
                    }}
                    aria-label={taskDone ? `「${name}」を未完了に戻す` : `「${name}」を完了にする`}
                    className="size-4 shrink-0 cursor-pointer accent-ai"
                  />
                  <button
                    type="button"
                    data-task-opener={task.id}
                    onClick={() => {
                      onOpen(task.id);
                    }}
                    className={cx(
                      'min-h-7 min-w-0 flex-1 truncate rounded text-left text-xs hover:underline hover:underline-offset-4',
                      taskDone ? 'text-ink-muted line-through' : 'text-ink',
                    )}
                  >
                    {name}
                  </button>
                </li>
              </TaskContextMenu>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** マウスのクリックか（指のタップ・ペン・キーボードではない） */
function isMouseClick(event: MouseEvent): boolean {
  const pointerType = (event as MouseEvent & { pointerType?: string }).pointerType ?? 'mouse';
  return event.detail > 0 && pointerType === 'mouse';
}

/**
 * ボードのカード。ダブルクリックで詳細を開き（キーボードでは Enter、指では 1 回のタップ）、
 * つかんで動かすと移動する。
 * キーボードでは Space で持ち上げ、矢印キーで動かし、もう一度 Space で置く。
 * 受け取るものが変わらなければ描き直さない（ほかのカードが変わったときに、全部を描き直さないため）
 */
export const BoardCard = memo(function BoardCard({
  task,
  statuses,
  tags,
  now,
  subtasks,
  onOpen,
}: CardContentProps & { subtasks: readonly Task[]; onOpen: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'card', statusId: task.statusId },
    attributes: { roleDescription: '移動できるカード' },
  });
  const selected = useTaskSelected(task.id);

  return (
    <TaskContextMenu task={task}>
      <li
        ref={setNodeRef}
        style={{ transform: CSS.Translate.toString(transform), transition }}
        className={cx(isDragging && 'opacity-40')}
        onKeyDown={(event) => {
          // Enter で詳細を開く（Space は持ち上げに使う）。持ち上げている間は開かない
          if (event.key === 'Enter' && !isDragging && !event.nativeEvent.isComposing) {
            event.preventDefault();
            onOpen(task.id);
          }
        }}
      >
        <div
          className={cx(
            'relative overflow-hidden rounded-lg shadow-sm transition-shadow',
            // 押して選んだカードは、ノートと同じ青い枠（1 件だけ）
            selected
              ? 'bg-ai-soft ring-1 ring-ai'
              : 'bg-paper-raised ring-1 ring-line/80 hover:shadow-md hover:ring-line',
          )}
        >
          <div className="flex">
            <span className={CHECK_COLUMN_CLASS}>
              <DoneCheckbox task={task} statuses={statuses} />
            </span>
            <div
              {...attributes}
              {...listeners}
              data-task-opener={task.id}
              data-task-card=""
              aria-current={selected ? 'true' : undefined}
              onClick={(event) => {
                // マウスで押すと選ぶ（開くのはダブルクリック）。指のタップ・キーボードではすぐ開く
                if (isMouseClick(event.nativeEvent)) selectTask(task.id);
                else onOpen(task.id);
              }}
              onDoubleClick={() => {
                onOpen(task.id);
              }}
              className="flex min-w-0 flex-1 cursor-grab py-2.5 pr-2.5 text-left active:cursor-grabbing"
            >
              <CardBody task={task} statuses={statuses} tags={tags} now={now} />
            </div>
          </div>
          {subtasks.length > 0 && (
            <SubtaskList parent={task} subtasks={subtasks} statuses={statuses} onOpen={onOpen} />
          )}
        </div>
      </li>
    </TaskContextMenu>
  );
});

/**
 * 動かさないカード（「完了」の画面で、ステータスの列に分けずに並べる）。ダブルクリック（Enter）で詳細を開く
 */
export function StaticTaskCard({
  task,
  statuses,
  tags,
  now,
  onOpen,
}: CardContentProps & { onOpen: (id: string) => void }) {
  const selected = useTaskSelected(task.id);
  return (
    <TaskContextMenu task={task}>
      <li
        className={cx(
          'flex overflow-hidden rounded-lg shadow-sm transition-shadow',
          selected
            ? 'bg-ai-soft ring-1 ring-ai'
            : 'bg-paper-raised ring-1 ring-line/80 hover:shadow-md hover:ring-line',
        )}
      >
        <span className={CHECK_COLUMN_CLASS}>
          <DoneCheckbox task={task} statuses={statuses} />
        </span>
        <button
          type="button"
          data-task-opener={task.id}
          data-task-card=""
          aria-current={selected ? 'true' : undefined}
          // マウスは 1 回で選び、ダブルクリックで開く。キーボード（Enter・Space）と指では 1 回で開く
          onClick={(event) => {
            if (isMouseClick(event.nativeEvent)) selectTask(task.id);
            else onOpen(task.id);
          }}
          onDoubleClick={() => {
            onOpen(task.id);
          }}
          className="flex min-w-0 flex-1 py-2.5 pr-2.5 text-left"
        >
          <CardBody task={task} statuses={statuses} tags={tags} now={now} />
        </button>
      </li>
    </TaskContextMenu>
  );
}

/** ドラッグ中に指先（マウス）について動くカード */
export function CardOverlay(props: CardContentProps) {
  return (
    <div className={cx(cardClass, 'cursor-grabbing p-0 shadow-xl ring-ai/40')}>
      <span className={CHECK_COLUMN_CLASS}>
        <span aria-hidden="true" className="size-4 rounded-sm ring-1 ring-ink/40" />
      </span>
      <div className="min-w-0 flex-1 py-2.5 pr-2.5">
        <CardBody {...props} />
      </div>
    </div>
  );
}
