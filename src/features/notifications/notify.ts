/**
 * 端末の通知を出す（2026-12-18）。Service Worker があればそちらから出す
 * （Android の Chrome は new Notification を使えず、押したときにアプリを開くのも Service Worker の役目のため）
 */

/** この端末・ブラウザで通知を使えるか */
export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export interface NotifyInput {
  title: string;
  body: string;
  /** 同じ tag の通知は 1 つにまとまる */
  tag: string;
  /** 押したときに開くアドレス（ハッシュの中。例：/calendar） */
  path: string;
}

function hashUrl(path: string): string {
  return `${import.meta.env.BASE_URL}#${path}`;
}

export async function showNotification(input: NotifyInput): Promise<void> {
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  const options: NotificationOptions = {
    body: input.body,
    tag: input.tag,
    icon: `${import.meta.env.BASE_URL}icons/icon-192.png`,
    data: { url: hashUrl(input.path) },
  };
  const registration =
    'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
  if (registration) {
    await registration.showNotification(input.title, options);
    return;
  }
  const notification = new Notification(input.title, options);
  notification.onclick = () => {
    window.focus();
    window.location.hash = input.path;
    notification.close();
  };
}
