import { useEffect, useRef } from 'react';
import { remindersBetween } from '../../domain/reminders';
import {
  useCalendarSettings,
  useEvents,
  useStatuses,
  useTasks,
} from '../../state/liveData';
import { claimReminder, useReminderPrefs } from '../../state/reminderPrefs';
import { notificationsSupported, showNotification } from './notify';

/** 確かめる間隔（裏のタブではブラウザが 1 分ごとにまで遅らせる） */
const CHECK_MS = 30_000;
/** 開いたとき、少し前に来た知らせも拾う（開き直した直後の取りこぼしを防ぐ） */
const CATCH_UP_MS = 60_000;

/**
 * アプリを開いている間、時間になった予定・タスクの期限を端末の通知で知らせる（2026-12-18 の依頼）。
 * 閉じている間は動かない（サーバーを持たないため）。AppLayout で 1 回だけ使う
 */
export function useReminderNotifications(): void {
  const prefs = useReminderPrefs();
  const events = useEvents();
  const tasks = useTasks();
  const statuses = useStatuses();
  const calendarSettings = useCalendarSettings();
  // 前に確かめた時刻。これより後で今までに来た知らせを出す
  const lastCheck = useRef<Date | null>(null);

  const eventList = events.status === 'ready' ? events.data : null;
  const taskList = tasks.status === 'ready' ? tasks.data : null;
  const statusList = statuses.status === 'ready' ? statuses.data : null;
  const settings = calendarSettings.status === 'ready' ? calendarSettings.data : null;

  useEffect(() => {
    if (!prefs.enabled || !notificationsSupported()) return;
    if (eventList === null || taskList === null || statusList === null || settings === null) {
      return;
    }
    const input = {
      events: eventList,
      tasks: taskList,
      statuses: statusList,
      calendarSettings: settings,
    };
    function check() {
      if (Notification.permission !== 'granted') return;
      const now = new Date();
      const from = lastCheck.current ?? new Date(now.getTime() - CATCH_UP_MS);
      lastCheck.current = now;
      for (const reminder of remindersBetween(input, prefs, from, now)) {
        if (!claimReminder(reminder.key, now)) continue;
        void showNotification({
          title: reminder.title,
          body: reminder.body,
          tag: reminder.key,
          path: reminder.path,
        }).catch((error: unknown) => {
          console.error('通知を出せませんでした', error);
        });
      }
    }
    check();
    const timer = window.setInterval(check, CHECK_MS);
    // 裏から戻ったときも、すぐ確かめる
    const handleVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', handleVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisible);
    };
  }, [prefs, eventList, taskList, statusList, settings]);
}
