import { EMPTY_QUERY, parseTaskQuery, type TaskQuery } from '../domain/query';

/** タスクの表示形式（リスト〔表〕は 2026-12-15 に廃止し、ボードを既定にした） */
export type TaskLayout = 'board' | 'calendar' | 'timeline';

export const TASK_LAYOUTS: readonly TaskLayout[] = ['board', 'calendar', 'timeline'];

export interface DisplayPrefs {
  /** null は既定（ボード） */
  layout: TaskLayout | null;
  /** 「すべてのタスク」画面のフィルター・並び替え */
  query: TaskQuery;
}

export const DEFAULT_DISPLAY_PREFS: DisplayPrefs = {
  layout: null,
  query: EMPTY_QUERY,
};

/** 保存されていた値を検証する（壊れていたり古い形式なら既定値に戻す。前のリスト・表はボードになる） */
export function parseDisplayPrefs(value: unknown): DisplayPrefs {
  if (typeof value !== 'object' || value === null) return DEFAULT_DISPLAY_PREFS;
  const layout = 'layout' in value ? value.layout : null;
  return {
    layout: TASK_LAYOUTS.find((l) => l === layout) ?? null,
    query: 'query' in value ? parseTaskQuery(value.query) : EMPTY_QUERY,
  };
}
