/** 設定の画面の区分（サイドパネルに並べ、1 つずつ開く。2026-12-17 の依頼で 1 枚の画面から分けた） */
export const SETTINGS_SECTIONS = [
  { id: 'account', title: 'アカウント' },
  { id: 'theme', title: '表示テーマ' },
  { id: 'notifications', title: '通知' },
  { id: 'statuses', title: 'ステータス' },
  { id: 'tags', title: 'タグ' },
  { id: 'projects', title: 'プロジェクト' },
  { id: 'workdays', title: '営業日・休み' },
  { id: 'formulas', title: '日付の式' },
  { id: 'backup', title: 'バックアップ' },
  { id: 'trash', title: 'ゴミ箱' },
] as const;

export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]['id'];

/** アドレスの区分の名前から、区分を探す（知らない名前なら null） */
export function settingsSectionOf(
  id: string | undefined,
): (typeof SETTINGS_SECTIONS)[number] | null {
  return SETTINGS_SECTIONS.find((section) => section.id === id) ?? null;
}
