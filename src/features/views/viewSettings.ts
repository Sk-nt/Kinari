import type { TaskQuery } from '../../domain/query';
import type { TaskLayout } from '../../state/displayPrefsSchema';

/** 画面に表示するための、表示形式と絞り込みの設定 */
export interface ViewSettings {
  layout: TaskLayout;
  query: TaskQuery;
}
