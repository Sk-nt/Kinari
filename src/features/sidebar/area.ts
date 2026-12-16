/** サイドバーの左端のアイコンで切り替える、アプリの種類 */
export type AppArea = 'tasks' | 'notes' | 'calendar';

/** いまの画面がどの種類か（設定はどれでもない） */
export function areaOf(pathname: string): AppArea | null {
  if (pathname === '/settings') return null;
  if (pathname === '/notes' || pathname.startsWith('/notes/')) return 'notes';
  if (pathname === '/calendar' || pathname.startsWith('/calendar/')) return 'calendar';
  return 'tasks';
}
