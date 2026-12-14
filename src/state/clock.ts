import { useSyncExternalStore } from 'react';
import type { DateOnly } from '../domain/types';
import { toDateOnly } from '../lib/date';

/** 「今日」や期限切れの表示を、時間の経過に合わせて更新する間隔 */
const TICK_MS = 30_000;

let current = new Date();
let today: DateOnly = toDateOnly(current);
const listeners = new Set<() => void>();
let timer: number | undefined;

function tick(): void {
  current = new Date();
  today = toDateOnly(current);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) {
    tick();
    timer = window.setInterval(tick, TICK_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}

function getSnapshot(): Date {
  return current;
}

/** 現在時刻（30 秒ごとに更新）。描画中に new Date() を呼ばずに済むようにする */
export function useNow(): Date {
  return useSyncExternalStore(subscribe, getSnapshot);
}

/**
 * 今日の日付（yyyy-MM-dd）。時計は 30 秒ごとに進むが、日付が変わったときだけ描き直す。
 * 時刻まで要らない画面はこちらを使う
 */
export function useToday(): DateOnly {
  return useSyncExternalStore(subscribe, () => today);
}
