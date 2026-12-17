import { expect, test, type Page } from '@playwright/test';
import { cardTitles, cards, setTaskField } from './taskBoard';

test.use({ viewport: { width: 1280, height: 800 } });

async function addTask(page: Page, title: string) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await page.keyboard.type(title);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
}

async function setStatus(page: Page, title: string, status: string) {
  await setTaskField(page, title, 'ステータス', status);
}

async function setPriority(page: Page, title: string, priority: string) {
  await setTaskField(page, title, '優先度', priority);
}

/** フィルターに「ステータスがいずれか：<status>」を加える */
async function filterByStatus(page: Page, status: string) {
  await page.getByRole('button', { name: /^フィルター(（\d+）)?$/ }).click();
  await page.getByRole('button', { name: '条件を追加' }).click();
  await page.getByLabel('条件 1 の項目').selectOption({ label: 'ステータス' });
  await page
    .getByRole('group', { name: '条件 1 の値' })
    .getByRole('checkbox', { name: status })
    .check();
  await page.keyboard.press('Escape');
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
});

test('ステータスで絞り込め、リロードしても残る', async ({ page }) => {
  await addTask(page, '買い物');
  await addTask(page, '資料作成');
  await setStatus(page, '資料作成', '進行中');

  await filterByStatus(page, '進行中');
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page)).toContainText('資料作成');
  await expect(page.getByRole('button', { name: 'フィルター（1）' })).toBeVisible();

  await page.reload();
  await expect(cards(page)).toHaveCount(1);

  // ボタンの右端の × で、フィルターを解除する
  await page.getByRole('button', { name: 'フィルターを解除' }).click();
  await expect(cards(page)).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'フィルター', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'フィルターを解除' })).toHaveCount(0);
});

test('条件の設定の欄は、右上の × で閉じる（条件は残る）', async ({ page }) => {
  await addTask(page, '月次レポート');
  await addTask(page, '歯医者');
  await page.getByRole('button', { name: /^フィルター(（\d+）)?$/ }).click();
  await page.getByRole('button', { name: '条件を追加' }).click();
  await page.getByRole('textbox', { name: '条件 1 の値' }).fill('レポ');
  await page.getByRole('button', { name: 'フィルターの設定を閉じる' }).click();
  await expect(page.getByRole('textbox', { name: '条件 1 の値' })).toHaveCount(0);
  await expect(cards(page)).toHaveCount(1);

  await page.getByRole('button', { name: /^並び替え(（\d+）)?$/ }).click();
  await page.getByRole('button', { name: '並び替えを追加' }).click();
  await page.getByRole('button', { name: '並び替えの設定を閉じる' }).click();
  await expect(page.getByRole('button', { name: '並び替え（1）' })).toBeVisible();
  await page.getByRole('button', { name: '並び替えを解除' }).click();
  await expect(page.getByRole('button', { name: '並び替え', exact: true })).toBeVisible();
});

test('タイトルの文字で絞り込め、合うものがなければその旨を表示する', async ({ page }) => {
  await addTask(page, '月次レポート');
  await addTask(page, '歯医者');

  await page.getByRole('button', { name: /^フィルター(（\d+）)?$/ }).click();
  await page.getByRole('button', { name: '条件を追加' }).click();
  const value = page.getByRole('textbox', { name: '条件 1 の値' });
  await value.fill('レポ');
  await expect(cards(page)).toHaveCount(1);
  await value.fill('存在しない言葉');
  await page.keyboard.press('Escape');
  await expect(page.getByText('条件に合うタスクはありません')).toBeVisible();

  await page.getByRole('button', { name: /^フィルター(（\d+）)?$/ }).click();
  await page.getByRole('button', { name: '条件 1 を削除' }).click();
  await page.keyboard.press('Escape');
  await expect(cards(page)).toHaveCount(2);
});

test('優先度で並び替えられる（未設定は最後）', async ({ page }) => {
  await addTask(page, '低いもの');
  await addTask(page, '未設定のもの');
  await addTask(page, '高いもの');
  await setPriority(page, '低いもの', '低');
  await setPriority(page, '高いもの', '高');

  await page.getByRole('button', { name: /^並び替え(（\d+）)?$/ }).click();
  await page.getByRole('button', { name: '並び替えを追加' }).click();
  await page.getByLabel('並び替え 1 の項目').selectOption({ label: '優先度' });
  await page.keyboard.press('Escape');

  await expect.poll(() => cardTitles(page)).toEqual(['高いもの', '低いもの', '未設定のもの']);

  await page.getByRole('button', { name: /^並び替え(（\d+）)?$/ }).click();
  await page.getByLabel('並び替え 1 の向き').selectOption('desc');
  await page.keyboard.press('Escape');
  await expect.poll(() => cardTitles(page)).toEqual(['低いもの', '高いもの', '未設定のもの']);
});

test('グループの切り替えはない（ボードはステータスの列で分ける）', async ({ page }) => {
  await expect(page.getByLabel('グループ')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '表示する列' })).toHaveCount(0);
});

test('ビューを保存する機能はない', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'ビューとして保存' })).toHaveCount(0);
  await expect(page.getByRole('complementary').getByText('ビュー', { exact: true })).toHaveCount(0);
});
