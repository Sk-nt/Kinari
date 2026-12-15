import { expect, test, type Page } from '@playwright/test';
import { card, column } from './taskBoard';

/** スマホの画面幅で、主な流れが使えるかを確かめる */

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
});

test('＋ボタンで追加し、タップで開く全画面の詳細で編集できる', async ({ page }) => {
  await page.getByRole('button', { name: '新しいタスク' }).first().click();
  await page.keyboard.type('スマホで追加');
  await page.keyboard.press('Enter');
  const target = card(page, 'スマホで追加');
  await expect(target).toBeVisible();
  await expectNoHorizontalOverflow(page);

  // 指では 1 回のタップで開く
  await target.tap();
  const panel = page.getByRole('dialog');
  await expect(panel.getByRole('textbox', { name: 'タイトル', exact: true })).toHaveValue(
    'スマホで追加',
  );
  const box = await panel.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(370);

  // 狭い画面では、右の「タスクの設定」は押したときだけ重ねて出す
  await panel.getByRole('button', { name: 'タスクの設定', exact: true }).tap();
  await panel.getByLabel('ステータス', { exact: true }).selectOption({ label: '進行中' });
  await panel.getByRole('button', { name: 'タスクの設定を閉じる' }).tap();
  await panel.getByRole('button', { name: '詳細を閉じる' }).tap();
  await expect(panel).toBeHidden();
  await expect(column(page, '進行中')).toContainText('スマホで追加');
});

test('ボードはページ全体からはみ出さない', async ({ page }) => {
  await page.getByRole('button', { name: '新しいタスク' }).first().click();
  await page.keyboard.type('横幅の確認');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'すべてのタスク' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('設定画面ははみ出さず、操作できる', async ({ page }) => {
  await page.getByRole('button', { name: 'メニューを開く' }).click();
  await page.getByRole('dialog', { name: 'メニュー' }).getByRole('link', { name: '設定' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '設定' })).toBeVisible();

  await page.getByLabel('新しいタグの名前').fill('スマホのタグ');
  await page.getByRole('button', { name: 'タグを追加' }).click();
  await expect(page.getByRole('textbox', { name: 'タグ「スマホのタグ」の名前' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
