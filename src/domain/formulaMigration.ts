import { normalizeFormula } from './dateRule';

/**
 * 予定 1 件の日付のルールの式を、新しい形（スプレッドシートの関数）にそろえる（2026-12-17）。
 * 移行（IndexedDB のスキーマ v11・バックアップの v10 → v11）で使う。読めない式はそのまま残す
 */
export function migrateEventFormula(event: Record<string, unknown>): void {
  const rule = event.dateRule;
  if (typeof rule !== 'object' || rule === null) return;
  const record = rule as Record<string, unknown>;
  if (record.kind !== 'formula' || typeof record.expression !== 'string') return;
  try {
    record.expression = normalizeFormula(record.expression);
  } catch {
    // 読めない式は、そのまま残す（開いたときに直せる）
  }
}
