import { format } from 'date-fns';
import { Link } from 'react-router';
import { ArrowRightIcon as ArrowRight } from '../../../components/icons';
import { SMART_VIEW_SELECTORS } from '../../../domain/smartViews';
import { cx } from '../../../lib/cx';
import { useNow } from '../../../state/clock';
import { useProjects, useStatuses, useTags, useTasks } from '../../../state/liveData';
import { useTaskPanel } from '../../../state/taskPanel';
import { selectTask, useTaskSelected } from '../../../state/taskSelection';
import type { StatusDef, Task } from '../../../domain/types';
import { TaskContextMenu } from '../../tasks/TaskContextMenu';
import { DoneCheckbox } from './BoardCard';

/** マウスのクリックか（指のタップ・ペン・キーボードではない） */
function isMouseClick(event: MouseEvent): boolean {
  const pointerType = (event as MouseEvent & { pointerType?: string }).pointerType ?? 'mouse';
  return event.detail > 0 && pointerType === 'mouse';
}

function DoneRow({
  task,
  statuses,
  onOpen,
}: {
  task: Task;
  statuses: readonly StatusDef[];
  onOpen: (id: string) => void;
}) {
  const selected = useTaskSelected(task.id);
  const title = task.title === '' ? '無題' : task.title;
  return (
    <TaskContextMenu task={task}>
      <li
        className={cx(
          'flex items-center rounded-md',
          selected ? 'bg-ai-soft ring-1 ring-ai' : 'hover:bg-paper-sunken',
        )}
      >
        <span className="flex w-9 shrink-0 justify-center">
          <DoneCheckbox task={task} statuses={statuses} />
        </span>
        <button
          type="button"
          data-task-opener={task.id}
          aria-current={selected ? 'true' : undefined}
          // ボードのカードと同じ：マウスは 1 回で選び、ダブルクリックで開く。キーボード・指では 1 回で開く
          onClick={(event) => {
            if (isMouseClick(event.nativeEvent)) selectTask(task.id);
            else onOpen(task.id);
          }}
          onDoubleClick={() => {
            onOpen(task.id);
          }}
          className="flex min-h-9 min-w-0 flex-1 items-center gap-3 pr-2 text-left text-sm"
        >
          <span className="min-w-0 flex-1 truncate text-ink-muted line-through">{title}</span>
          {task.completedAt !== null && (
            <span className="shrink-0 text-xs text-ink-muted tabular-nums">
              {format(new Date(task.completedAt), 'M/d')}
              <span className="sr-only">に完了</span>
            </span>
          )}
        </button>
      </li>
    </TaskContextMenu>
  );
}

/**
 * 「すべてのタスク」の下 3 分の 1 に出す、完了したタスクの簡単な一覧（最近完了したものから）。
 * 多いときはこの中だけをスクロールする。くわしくは「完了」の画面で見る
 */
export function DoneTaskList() {
  const tasks = useTasks();
  const statuses = useStatuses();
  const tags = useTags();
  const projects = useProjects();
  const now = useNow();
  const { openTask } = useTaskPanel();

  const ready =
    tasks.status === 'ready' &&
    statuses.status === 'ready' &&
    tags.status === 'ready' &&
    projects.status === 'ready';
  // ready のときだけ中身がある（型を絞るため、ここで取り出しておく）
  const statusList = statuses.status === 'ready' ? statuses.data : [];
  const done = ready
    ? SMART_VIEW_SELECTORS.done(tasks.data, {
        statuses: statuses.data,
        tags: tags.data,
        projects: projects.data,
        now,
      }).tasks
    : [];

  return (
    <section
      aria-labelledby="done-task-list-heading"
      className="flex min-h-0 flex-1 flex-col rounded-lg border border-line bg-paper-raised"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-line px-3 py-2">
        <h2 id="done-task-list-heading" className="text-sm font-semibold text-ink">
          完了したタスク
          <span className="ml-2 text-xs font-normal text-ink-muted tabular-nums">
            {`${String(done.length)} 件`}
          </span>
        </h2>
        {/* 「完了」の画面へ。見た目は矢印のボタン（読み上げでは行き先を言う） */}
        <Link
          to="/done"
          aria-label="「完了」の画面で見る"
          title="「完了」の画面で見る"
          className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-paper-sunken hover:text-ink"
        >
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      {ready && done.length > 0 ? (
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-1.5">
          {done.map((task) => (
            <DoneRow key={task.id} task={task} statuses={statusList} onOpen={openTask} />
          ))}
        </ul>
      ) : (
        <p className="px-3 py-3 text-sm text-ink-muted">
          {ready ? '完了したものはまだありません。' : '読み込んでいます…'}
        </p>
      )}
    </section>
  );
}
