/** サイドバーの左端のアイコンで切り替える、アプリの種類（設定は ≡ のメニューから開く） */
export type AppArea = 'tasks' | 'notes' | 'calendar' | 'settings';

/** いまの画面がどの種類か */
export function areaOf(pathname: string): AppArea {
  if (pathname === '/settings' || pathname.startsWith('/settings/')) return 'settings';
  if (pathname === '/notes' || pathname.startsWith('/notes/')) return 'notes';
  if (pathname === '/calendar' || pathname.startsWith('/calendar/')) return 'calendar';
  return 'tasks';
}
