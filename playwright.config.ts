import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const isCI = Boolean(process.env.CI);

// 事前に `npm run build` を実行しておくこと（ビルド済みの dist をプレビューサーバーで配信して確認する）
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${String(PORT)}/Ledger/`,
    trace: 'on-first-retry',
    // 1 つの操作が止まったときに、テスト全体の時間切れではなく、その操作の場所で失敗させる
    actionTimeout: 10_000,
    // Service Worker はテストの邪魔にならないよう止める（pwa.spec.ts だけで動かす）
    serviceWorkers: 'block',
    // 最初の「ログインする／ログインせずに使う」の画面は「ログインせずに使う」を選んだことにする
    // （CI のビルドには同期の接続先が入るため。この画面は welcome.spec.ts で確かめる）
    storageState: {
      cookies: [],
      origins: [
        {
          origin: `http://localhost:${String(PORT)}`,
          localStorage: [{ name: 'ledger:sync-welcome-skipped', value: '1' }],
        },
      ],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run preview -- --port ${String(PORT)} --strictPort`,
    url: `http://localhost:${String(PORT)}/Ledger/`,
    reuseExistingServer: !isCI,
  },
});
