import { taskTime } from '../../domain/agenda';
import { taskSpan, type SpanInput } from '../../domain/calendar';
import type { EventOccurrence } from '../../domain/events';
import type { DateOnly, Task } from '../../domain/types';

/** カレンダーの帯にするもの（予定の 1 回か、タスク） */
export type CalendarItem =
  { kind: 'event'; occurrence: EventOccurrence } | { kind: 'task'; task: Task };

/**
 * 何日かにまたがる予定・日付だけのタスクを、帯にするものとして集める（2026-12-17）。
 * 1 日だけのものは帯にせず、その日のマスに並べる
 */
export function multiDaySpans(
  occurrences: readonly EventOccurrence[],
  tasks: readonly Task[],
): SpanInput<CalendarItem>[] {
  const spans: SpanInput<CalendarItem>[] = [];
  for (const occurrence of occurrences) {
    if (occurrence.startDate < occurrence.endDate) {
      spans.push({
        key: `event:${occurrence.event.id}:${occurrence.startDate}`,
        item: { kind: 'event', occurrence },
        start: occurrence.startDate,
        end: occurrence.endDate,
      });
    }
  }
  for (const task of tasks) {
    const span = taskSpan(task);
    if (span !== null && span.start < span.end && taskTime(task) === null) {
      spans.push({
        key: `task:${task.id}`,
        item: { kind: 'task', task },
        start: span.start,
        end: span.end,
      });
    }
  }
  return spans;
}

/** その日だけの予定（何日かにまたがらないもの） */
export function singleDayOccurrences(
  occurrences: readonly EventOccurrence[],
  date: DateOnly,
): EventOccurrence[] {
  return occurrences.filter((o) => o.startDate === date && o.endDate === date);
}

/** その日だけの日付のタスク（帯にしないもの）。時刻のあるものは含めない */
export function singleDayTasks(tasks: readonly Task[], date: DateOnly): Task[] {
  return tasks.filter((task) => {
    if (taskTime(task) !== null) return false;
    const span = taskSpan(task);
    return span !== null && span.start === date && span.end === date;
  });
}

/**
 * 並べた日の、その日だけのもの（予定・タスク）を、1 日ぶんの帯として集める。
 * 何日かにまたがる帯と一緒に段を割り当てると、空いている上の段に入る（2026-12-17。前は帯の段の
 * 下にまとめて並べていたので、その日に帯がなくても下へずれていた）。
 * timed：時刻のある予定・タスクも含める（月の表示）。週・日の表示では時刻の欄に出すので含めない
 */
export function singleDaySpans(
  days: readonly DateOnly[],
  occurrences: readonly EventOccurrence[],
  tasks: readonly Task[],
  timed: boolean,
): SpanInput<CalendarItem>[] {
  const spans: SpanInput<CalendarItem>[] = [];
  for (const date of days) {
    for (const occurrence of singleDayOccurrences(occurrences, date)) {
      if (!timed && !occurrence.event.allDay) continue;
      spans.push({
        key: `event:${occurrence.event.id}:${occurrence.startDate}`,
        item: { kind: 'event', occurrence },
        start: date,
        end: date,
      });
    }
    const dayTasks = [
      ...singleDayTasks(tasks, date),
      ...(timed ? tasks.filter((task) => taskTime(task)?.date === date) : []),
    ];
    for (const task of dayTasks) {
      spans.push({
        key: `task:${task.id}:${date}`,
        item: { kind: 'task', task },
        start: date,
        end: date,
      });
    }
  }
  return spans;
}
