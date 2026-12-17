import type { Task } from '../../domain/types';
import { cx } from '../../lib/cx';
import { useRepositories } from '../../state/repositoriesContext';
import { postponeTask } from './taskActions';
import { postponedDueDate } from '../../domain/postpone';

/** 「+1」：期日を 1 日延ばす（期日がない・過ぎているときは明日にする） */
export function PostponeButton({
  task,
  className,
  onPostpone,
}: {
  task: Task;
  className?: string;
  /** 下書きの編集のとき：保存せずに、延ばした期日を渡す */
  onPostpone?: (dueDate: string) => void;
}) {
  const repositories = useRepositories();
  const title = task.title === '' ? '無題' : task.title;
  return (
    <button
      type="button"
      aria-label={`「${title}」の期日を 1 日延ばす`}
      title="期日を 1 日延ばす（期限切れ・期日なしなら明日）"
      onClick={() => {
        // 押した時点の日付で決める（行ごとに時計を購読しない）
        if (onPostpone) onPostpone(postponedDueDate(task.dueDate, new Date()));
        else postponeTask(repositories, task, new Date());
      }}
      className={cx(
        'inline-flex min-h-7 min-w-7 shrink-0 items-center justify-center rounded border border-line px-1 text-xs font-medium text-ink-muted tabular-nums hover:bg-paper-sunken hover:text-ink',
        className,
      )}
    >
      +1
    </button>
  );
}
