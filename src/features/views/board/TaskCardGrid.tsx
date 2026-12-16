import { useMemo } from 'react';
import type { StatusDef, Tag, Task } from '../../../domain/types';
import { parseDateOnly } from '../../../lib/date';
import { useToday } from '../../../state/clock';
import { useTaskPanel } from '../../../state/taskPanel';
import { StaticTaskCard } from './BoardCard';

/**
 * タスクをカードにして、ステータスの列に分けずに並べる（「完了」の画面のボード）。
 * 並び順は受け取った順（完了は、最近完了したものから）
 */
export function TaskCardGrid({
  tasks,
  statuses,
  tags,
  label,
}: {
  tasks: readonly Task[];
  statuses: readonly StatusDef[];
  tags: readonly Tag[];
  label: string;
}) {
  // 完了したタスクだけを並べるので、期限切れの判定は出ない。期日の表示（今日・明日など）に要るのは日付だけなので、
  // 時刻が進むたびではなく日付が変わったときだけ描き直す
  const today = useToday();
  const now = useMemo(() => parseDateOnly(today), [today]);
  const { openTask } = useTaskPanel();
  return (
    <ul
      aria-label={label}
      className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] content-start gap-3 pt-1 pb-4"
    >
      {tasks.map((task) => (
        <StaticTaskCard
          key={task.id}
          task={task}
          statuses={statuses}
          tags={tags}
          now={now}
          onOpen={openTask}
        />
      ))}
    </ul>
  );
}
