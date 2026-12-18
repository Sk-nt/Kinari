import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { z } from 'zod';
import {
  DEFAULT_REMINDER_SETTINGS,
  REMINDER_LEAD_OPTIONS,
  type ReminderLead,
  type ReminderSettings,
} from '../domain/reminders';

/**
 * 通知の設定（2026-12-18）。通知の許可は端末ごとなので、設定もこの端末だけに持つ（同期しない）
 */
export interface ReminderPrefs extends ReminderSettings {
  /** 通知を使う */
  enabled: boolean;
}

const STORAGE_KEY = 'ledger:reminders';

const prefsSchema = z.object({
  enabled: z.boolean(),
  events: z.boolean(),
  tasks: z.boolean(),
  leadMinutes: z.custom<ReminderLead>(
    (value) =>
      typeof value === 'number' && (REMINDER_LEAD_OPTIONS as readonly number[]).includes(value),
  ),
  allDayTime: z.string().regex(/^\d{2}:\d{2}$/),
});

const DEFAULT_PREFS: ReminderPrefs = { enabled: false, ...DEFAULT_REMINDER_SETTINGS };

function readStored(): ReminderPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return DEFAULT_PREFS;
    const parsed = prefsSchema.safeParse({ ...DEFAULT_PREFS, ...(JSON.parse(raw) as object) });
    return parsed.success ? parsed.data : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

const prefsStore = createStore<ReminderPrefs>()(() => readStored());

export function useReminderPrefs(): ReminderPrefs {
  return useStore(prefsStore, (state) => state);
}

export function getReminderPrefs(): ReminderPrefs {
  return prefsStore.getState();
}

export function setReminderPrefs(patch: Partial<ReminderPrefs>): void {
  const next = { ...prefsStore.getState(), ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 保存できなくても、この画面の間は切り替える
  }
  prefsStore.setState(next, true);
}

const SENT_KEY = 'ledger:reminders-sent';
/** 出した通知の鍵を覚えておく長さ（2 日。開き直し・ほかのタブで同じ通知を 2 回出さない） */
const SENT_TTL = 2 * 24 * 60 * 60 * 1000;

/**
 * この鍵の通知をまだ出していなければ、出したことにして true を返す。
 * localStorage に覚えるので、ほかのタブ・開き直したあとでも 2 回は出さない
 */
export function claimReminder(key: string, now: Date): boolean {
  try {
    const raw = localStorage.getItem(SENT_KEY);
    const sent = raw === null ? {} : (JSON.parse(raw) as Record<string, number>);
    if (key in sent) return false;
    const fresh: Record<string, number> = { [key]: now.getTime() };
    for (const [other, time] of Object.entries(sent)) {
      if (now.getTime() - time < SENT_TTL) fresh[other] = time;
    }
    localStorage.setItem(SENT_KEY, JSON.stringify(fresh));
    return true;
  } catch {
    return true;
  }
}
