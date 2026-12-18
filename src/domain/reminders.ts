import { addDays } from 'date-fns';
import { parseDateOnly, toDateOnly } from '../lib/date';
import { eventOccurrences, eventTitle } from './events';
import { isTaskDone } from './task';
import type { CalendarEvent, CalendarSettings, StatusDef, Task, TimeOfDay } from './types';

/**
 * タスク・予定の通知（2026-12-18 の依頼）。アプリを開いている間だけ、時間になったら端末の通知を出す。
 * ここでは「いつ・何を知らせるか」だけを決める（通知を出すのは画面の側）
 */

/** 何分前に知らせるか（0 は時間ちょうど） */
export const REMINDER_LEAD_OPTIONS = [0, 5, 10, 15, 30, 60] as const;
export type ReminderLead = (typeof REMINDER_LEAD_OPTIONS)[number];

export interface ReminderSettings {
  /** 予定を知らせる */
  events: boolean;
  /** タスクの期限を知らせる */
  tasks: boolean;
  /** 時刻のある予定・期限を、何分前に知らせるか */
  leadMinutes: ReminderLead;
  /** 終日の予定と、時刻のない期限を、その日の何時に知らせるか */
  allDayTime: TimeOfDay;
}

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  events: true,
  tasks: true,
  leadMinutes: 10,
  allDayTime: '09:00',
};

export interface Reminder {
  /** 同じ知らせを 2 回出さないための鍵（種類・ID・回の日付・知らせる時刻） */
  key: string;
  kind: 'event' | 'task';
  /** 通知のタイトル */
  title: string;
  /** 通知の本文（いつのことか） */
  body: string;
  /** 知らせる時刻 */
  at: Date;
  /** 押したときに開くアドレス（ハッシュの中） */
  path: string;
}

function dateTime(date: string, time: TimeOfDay): Date {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  const result = parseDateOnly(date);
  result.setHours(hours, minutes, 0, 0);
  return result;
}

function leadLabel(minutes: number): string {
  if (minutes === 0) return '';
  return minutes >= 60 ? `（${String(minutes / 60)} 時間前）` : `（${String(minutes)} 分前）`;
}

/**
 * from より後で to までに知らせる時刻が来るもの（知らせる時刻の早い順）。
 * 消したタスク・終わったタスクは知らせない
 */
export function remindersBetween(
  input: {
    events: readonly CalendarEvent[];
    tasks: readonly Task[];
    statuses: readonly StatusDef[];
    calendarSettings?: CalendarSettings;
  },
  settings: ReminderSettings,
  from: Date,
  to: Date,
): Reminder[] {
  const lead = settings.leadMinutes * 60_000;
  const result: Reminder[] = [];
  const inRange = (at: Date) => at > from && at <= to;
  // 前の日から：知らせる時刻が開始より前（何分前）なので、日をまたぐ回も拾えるように広めに見る
  const firstDay = toDateOnly(addDays(from, -1));
  const lastDay = toDateOnly(addDays(to, 1));

  if (settings.events) {
    for (const event of input.events) {
      for (const occurrence of eventOccurrences(event, firstDay, lastDay, input.calendarSettings)) {
        const title = eventTitle(event);
        if (event.allDay) {
          const at = dateTime(occurrence.startDate, settings.allDayTime);
          if (!inRange(at)) continue;
          result.push({
            key: `event:${event.id}:${occurrence.startDate}:${settings.allDayTime}`,
            kind: 'event',
            title,
            body: '今日の予定（終日）',
            at,
            path: '/calendar',
          });
        } else {
          const at = new Date(dateTime(occurrence.startDate, event.startTime).getTime() - lead);
          if (!inRange(at)) continue;
          result.push({
            key: `event:${event.id}:${occurrence.startDate}:${String(settings.leadMinutes)}`,
            kind: 'event',
            title,
            body: `${event.startTime} からの予定${leadLabel(settings.leadMinutes)}`,
            at,
            path: '/calendar',
          });
        }
      }
    }
  }

  if (settings.tasks) {
    for (const task of input.tasks) {
      if (task.deletedAt !== null || task.dueDate === null) continue;
      if (isTaskDone(task, input.statuses)) continue;
      const title = task.title.trim() === '' ? '無題のタスク' : task.title;
      const at =
        task.dueTime === null
          ? dateTime(task.dueDate, settings.allDayTime)
          : new Date(dateTime(task.dueDate, task.dueTime).getTime() - lead);
      if (!inRange(at)) continue;
      result.push({
        key: `task:${task.id}:${task.dueDate}:${task.dueTime ?? settings.allDayTime}:${String(task.dueTime === null ? 0 : settings.leadMinutes)}`,
        kind: 'task',
        title,
        body:
          task.dueTime === null
            ? '今日が期限のタスク'
            : `${task.dueTime} が期限のタスク${leadLabel(settings.leadMinutes)}`,
        at,
        path: `/?task=${task.id}`,
      });
    }
  }

  return result.sort((a, b) => a.at.getTime() - b.at.getTime());
}
