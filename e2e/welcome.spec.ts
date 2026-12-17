import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// この画面は、同期の接続先が入ったビルドのときだけ出る（CI では Variables があれば入る）
test.skip(
  process.env.SYNC_CONFIGURED !== 'true',
  '同期の接続先がないビルドでは、最初の画面を出さない',
);

// ほかのテストとちがい、「ログインせずに使う」をまだ選んでいない端末にする
test.use({ storageState: { cookies: [], origins: [] } });

test('最初にログインするかを選び、ログインせずに使うと次からは出ない', async ({ page }) => {
  await page.goto('./');
  const welcome = page.getByRole('dialog', { name: 'Ledger へようこそ' });
  await expect(welcome).toBeVisible();
  await expect(welcome.getByRole('button', { name: 'Google でログイン' })).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);

  // Esc では閉じない（どちらかを選ぶ）
  await page.keyboard.press('Escape');
  await expect(welcome).toBeVisible();

  await welcome.getByRole('button', { name: 'ログインせずに使う' }).click();
  await expect(welcome).toBeHidden();

  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // ログインの確認（Firebase）が終わるのを待ってから、出ていないことを確かめる
  await page.waitForTimeout(2000);
  await expect(welcome).toHaveCount(0);
});
