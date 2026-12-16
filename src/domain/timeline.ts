import { addDays, addMonths, endOfMonth, startOfMonth, startOfWeek } from 'date-fns';
import { parseDateOnly, toDateOnly, WEEK_STARTS_ON } from '../lib/date';
import { taskSpan } from './calendar';
import type { DateOnly, Task } from './types';

/** タイムラインの表示期間。1 日は時間ごとの縦の表示、2 週・1 か月は前後へ続けて横にスクロールできる */
export type TimelineRange = 'day' | 'twoWeeks' | 'month';

export const TIMELINE_RANGES: readonly TimelineRange[] = ['day', 'twoWeeks', 'month'];

/** 期間の始まり（1 日はその日、2 週は週の始まり、1 か月は月の 1 日） */
export function periodStart(anchor: DateOnly, range: TimelineRange): DateOnly {
  const date = parseDateOnly(anchor);
  if (range === 'day') return anchor;
  return toDateOnly(
    range === 'twoWeeks' ? startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON }) : startOfMonth(date),
  );
}

/** 表示する日付（連続した日）。1 日はその日だけ、2 週は週の始まりから 14 日、1 か月はその月 */
export function timelineDays(anchor: DateOnly, range: TimelineRange): DateOnly[] {
  const first = parseDateOnly(periodStart(anchor, range));
  const last =
    range === 'day' ? first : range === 'twoWeeks' ? addDays(first, 13) : endOfMonth(first);
  return daysBetween(toDateOnly(first), toDateOnly(last));
}

/** from から to までの日（両端を含む） */
export function daysBetween(from: DateOnly, to: DateOnly): DateOnly[] {
  const days: DateOnly[] = [];
  const last = parseDateOnly(to);
  for (let day = parseDateOnly(from); day <= last; day = addDays(day, 1))
    days.push(toDateOnly(day));
  return days;
}

/** 前・次の期間の始まり（表示している期間の長さだけ動かす） */
export function shiftTimeline(anchor: DateOnly, range: TimelineRange, step: number): DateOnly {
  const date = parseDateOnly(periodStart(anchor, range));
  if (range === 'day') return toDateOnly(addDays(date, step));
  if (range === 'twoWeeks') return toDateOnly(addDays(date, step * 14));
  return toDateOnly(addMonths(date, step));
}

/**
 * 横にスクロールする表示で、先に描いておく範囲。基準日の期間の前に before 期間分、後ろに after 期間分
 */
export function scrollSpan(
  anchor: DateOnly,
  range: Exclude<TimelineRange, 'day'>,
  before = 2,
  after = 3,
): { start: DateOnly; end: DateOnly } {
  const start = shiftTimeline(anchor, range, -before);
  const end = toDateOnly(addDays(parseDateOnly(shiftTimeline(anchor, range, after + 1)), -1));
  return { start, end };
}

/** プロジェクトの行のキー（プロジェクトなしは NO_PROJECT） */
export const NO_PROJECT = 'none';

/**
 * 帯の端を to の日へ動かしたときの新しい日付。
 * 開始側は期日を越えず、期日側は開始日より前にならない。1 日だけの帯を伸ばすと、もう一方の端を開始日・期日として残す
 */
export function resizeTaskDates(
  task: Task,
  edge: 'start' | 'end',
  to: DateOnly,
): Pick<Task, 'dueDate' | 'startDate'> | null {
  const span = taskSpan(task);
  if (span === null) return null;
  if (edge === 'start') {
    const start = to > span.end ? span.end : to;
    return { startDate: start, dueDate: span.end };
  }
  const end = to < span.start ? span.start : to;
  return { startDate: span.start === end ? task.startDate : span.start, dueDate: end };
}
