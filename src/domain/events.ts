import { addDays, differenceInCalendarDays } from 'date-fns';
import { parseDateOnly, toDateOnly } from '../lib/date';
import { DomainError } from './errors';
import { nextOccurrence } from './recurrence';
import { dateRuleDates } from './dateRule';
import type { CalendarEvent, CalendarSettings, DateOnly, TimeOfDay } from './types';
import { DEFAULT_CALENDAR_SETTINGS } from './workdays';

/** カレンダーに出す 1 回分の予定（繰り返しなら、その回の日付） */
export interface EventOccurrence {
  event: CalendarEvent;
  startDate: DateOnly;
  endDate: DateOnly;
}

/** 繰り返しを展開する上限（毎日の予定を 30 年分たどっても止まるように） */
const MAX_STEPS = 11000;

/** 予定が何日にまたがるか（同じ日なら 0） */
export function eventDays(event: Pick<CalendarEvent, 'startDate' | 'endDate'>): number {
  return Math.max(
    0,
    differenceInCalendarDays(parseDateOnly(event.endDate), parseDateOnly(event.startDate)),
  );
}

function shift(date: DateOnly, days: number): DateOnly {
  return toDateOnly(addDays(parseDateOnly(date), days));
}

/** from〜to の日（両端を含む）に重なる回。開始日の早い順 */
export function eventOccurrences(
  event: CalendarEvent,
  from: DateOnly,
  to: DateOnly,
  settings: CalendarSettings = DEFAULT_CALENDAR_SETTINGS,
): EventOccurrence[] {
  const days = eventDays(event);
  const result: EventOccurrence[] = [];
  // 日付のルール（5 のつく日・営業日・式など）があれば、それで回の日付を決める
  const rule = event.dateRule ?? null;
  if (rule !== null) {
    return dateRuleDates(
      rule,
      shift(from, -days),
      to,
      settings,
      event.startDate,
      event.recurrenceUntil,
    ).map((start) => ({ event, startDate: start, endDate: shift(start, days) }));
  }
  let start = event.startDate;
  for (let i = 0; i < MAX_STEPS; i += 1) {
    if (start > to) break;
    if (event.recurrenceUntil !== null && start > event.recurrenceUntil) break;
    const end = shift(start, days);
    if (end >= from) result.push({ event, startDate: start, endDate: end });
    if (event.recurrence === null) break;
    start = nextOccurrence(event.recurrence, start);
  }
  return result;
}

/** 範囲に重なる、すべての予定の回（開始日・開始時刻の順。終日を先に） */
export function occurrencesBetween(
  events: readonly CalendarEvent[],
  from: DateOnly,
  to: DateOnly,
  settings: CalendarSettings = DEFAULT_CALENDAR_SETTINGS,
): EventOccurrence[] {
  return events
    .flatMap((event) => eventOccurrences(event, from, to, settings))
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) ||
        Number(b.event.allDay) - Number(a.event.allDay) ||
        a.event.startTime.localeCompare(b.event.startTime) ||
        a.event.title.localeCompare(b.event.title),
    );
}

/** 予定の開始と終了が正しい順か確かめ、正しくなければ DomainError */
export function validateEventRange(event: {
  allDay: boolean;
  startDate: DateOnly;
  startTime: TimeOfDay;
  endDate: DateOnly;
  endTime: TimeOfDay;
}): void {
  if (event.endDate < event.startDate) {
    throw new DomainError('validation', '終了日は開始日より後にしてください');
  }
  if (!event.allDay && event.endDate === event.startDate && event.endTime < event.startTime) {
    throw new DomainError('validation', '終了時刻は開始時刻より後にしてください');
  }
}

/** 予定を、日数を保ったまま別の開始日へ動かしたときの開始日・終了日 */
export function moveEventDates(
  event: Pick<CalendarEvent, 'startDate' | 'endDate'>,
  startDate: DateOnly,
): { startDate: DateOnly; endDate: DateOnly } {
  return { startDate, endDate: shift(startDate, eventDays(event)) };
}

/** 「10:00〜11:30」「終日」のような時間の表示 */
export function eventTimeLabel(event: CalendarEvent): string {
  return event.allDay ? '終日' : `${event.startTime}〜${event.endTime}`;
}

/** 予定の名前（空なら「（タイトルなし）」） */
export function eventTitle(event: Pick<CalendarEvent, 'title'>): string {
  return event.title.trim() === '' ? '（タイトルなし）' : event.title;
}
