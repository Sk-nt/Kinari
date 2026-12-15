/**
 * Firebase の接続先。ビルドのときに環境変数（GitHub Actions の Variables）から入る。
 * この値はブラウザに配られる公開の識別子で、秘密ではない（データはログインとセキュリティルールで守る）。
 * 入っていないビルド（手元や E2E テスト）では同期の機能を出さない
 */
export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
}

export function readFirebaseConfig(
  env: Record<string, unknown> = import.meta.env,
): FirebaseConfig | null {
  const value = (key: string) => {
    const v = env[key];
    return typeof v === 'string' && v.trim() !== '' ? v.trim() : null;
  };
  const apiKey = value('VITE_FIREBASE_API_KEY');
  const authDomain = value('VITE_FIREBASE_AUTH_DOMAIN');
  const projectId = value('VITE_FIREBASE_PROJECT_ID');
  const appId = value('VITE_FIREBASE_APP_ID');
  if (apiKey === null || authDomain === null || projectId === null || appId === null) return null;
  return { apiKey, authDomain, projectId, appId };
}
