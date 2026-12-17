import { taskSpan } from './calendar';
import type { EventOccurrence } from './events';
import type { DateOnly, Task, TimeOfDay } from './types';

/** その日の予定の 1 件。time は時刻（null は終日） */
export interface DayAgendaItem {
  task: Task;
  time: TimeOfDay | null;
}

/** タスクを表示する時刻。その日が期日なら期日の時刻、開始日なら開始の時刻 */
function timeOn(task: Task, day: DateOnly): TimeOfDay | null {
  if (task.dueDate === day && task.dueTime !== null) return task.dueTime;
  if (task.startDate === day && task.startTime !== null) return task.startTime;
  return null;
}

/**
 * その日にかかるタスク（開始日〜期日にその日を含む）を、時刻のあるもの（早い順）→ 終日の順に並べる。
 * ゴミ箱のタスクは出さない（仕分けの機能はなくしたので、Inbox の印は見ない）
 */
export function dayAgenda(tasks: readonly Task[], day: DateOnly): DayAgendaItem[] {
  return tasks
    .filter((task) => {
      if (task.deletedAt !== null) return false;
      const span = taskSpan(task);
      return span !== null && span.start <= day && day <= span.end;
    })
    .map((task) => ({ task, time: timeOn(task, day) }))
    .sort((a, b) => {
      if (a.time !== b.time) {
        if (a.time === null) return 1;
        if (b.time === null) return -1;
        return a.time < b.time ? -1 : 1;
      }
      return a.task.order - b.task.order;
    });
}

/** 予定がある日の集合（週の帯に点を出すため） */
export function daysWithTasks(tasks: readonly Task[], days: readonly DateOnly[]): Set<DateOnly> {
  return new Set(days.filter((day) => dayAgenda(tasks, day).length > 0));
}

/** その日の予定（カレンダーの予定）の 1 件。time は時刻（null は終日、または前の日から続く予定） */
export interface DayEventItem {
  occurrence: EventOccurrence;
  time: TimeOfDay | null;
}

/** その日にかかる予定の回を、時刻のあるもの（早い順）→ 終日の順に並べる */
export function dayEvents(occurrences: readonly EventOccurrence[], day: DateOnly): DayEventItem[] {
  return occurrences
    .filter((occurrence) => occurrence.startDate <= day && day <= occurrence.endDate)
    .map((occurrence) => ({
      occurrence,
      time:
        occurrence.event.allDay || occurrence.startDate !== day ? null : occurrence.event.startTime,
    }))
    .sort((a, b) => {
      if (a.time === b.time) return 0;
      if (a.time === null) return 1;
      if (b.time === null) return -1;
      return a.time < b.time ? -1 : 1;
    });
}

/** 予定の回がかかる日 */
export function daysWithEvents(
  occurrences: readonly EventOccurrence[],
  days: readonly DateOnly[],
): Set<DateOnly> {
  return new Set(
    days.filter((day) =>
      occurrences.some((occurrence) => occurrence.startDate <= day && day <= occurrence.endDate),
    ),
  );
}

/** その日の 1 行（予定かタスク） */
export type AgendaRow = ({ kind: 'event' } & DayEventItem) | ({ kind: 'task' } & DayAgendaItem);

/** 予定とタスクを 1 つの列にする（時刻の早い順、終日は後ろ。同じ時刻なら予定が先） */
export function mergeAgenda(
  events: readonly DayEventItem[],
  tasks: readonly DayAgendaItem[],
): AgendaRow[] {
  const rows: AgendaRow[] = [
    ...events.map((item) => ({ kind: 'event' as const, ...item })),
    ...tasks.map((item) => ({ kind: 'task' as const, ...item })),
  ];
  // sort は安定なので、同じ時刻なら上で並べた順（予定 → タスク）のまま
  return rows.sort((a, b) => {
    if (a.time === b.time) return 0;
    if (a.time === null) return 1;
    if (b.time === null) return -1;
    return a.time < b.time ? -1 : 1;
  });
}
