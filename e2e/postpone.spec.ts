import { expect, test, type Page } from '@playwright/test';
import { cardMenu, openTask } from './taskBoard';

test.use({ viewport: { width: 1280, height: 800 } });

function dateFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function addTask(page: Page, title: string) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await page.keyboard.type(title);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
}

// 期日と +1 は、タスクの詳細（全画面）の「タスクの設定」にある
const due = (page: Page) => page.getByRole('dialog').getByLabel('期日', { exact: true });
const plusOne = (page: Page, title: string) =>
  page.getByRole('dialog').getByRole('button', { name: `「${title}」の期日を 1 日延ばす` });

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
});

test('+1 で期日が 1 日延び、期日なし・期限切れなら明日になる', async ({ page }) => {
  await addTask(page, '延ばすタスク');
  await openTask(page, '延ばすタスク');

  // 期日なし → 明日
  await plusOne(page, '延ばすタスク').click();
  await expect(due(page)).toHaveValue(dateFromToday(1));

  // 期日あり → その翌日
  await plusOne(page, '延ばすタスク').click();
  await expect(due(page)).toHaveValue(dateFromToday(2));

  // 期限切れ → 明日
  await due(page).fill(dateFromToday(-5));
  await plusOne(page, '延ばすタスク').click();
  await expect(due(page)).toHaveValue(dateFromToday(1));

  await page.reload();
  await expect(due(page)).toHaveValue(dateFromToday(1));
});

test('「元に戻す」で延ばす前の期日に戻せる', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => {
    errors.push(error.message);
  });
  await addTask(page, '戻すタスク');
  await openTask(page, '戻すタスク');
  await due(page).fill(dateFromToday(3));
  await plusOne(page, '戻すタスク').click();
  await expect(due(page)).toHaveValue(dateFromToday(4));
  const undo = page.getByRole('button', { name: '元に戻す' });
  await undo.click();
  // 押した通知は消える（押せたことの確認）
  await expect(undo).toHaveCount(0);
  await expect(page.getByText('操作に失敗しました')).toHaveCount(0);
  // 保存されたデータ（IndexedDB）でも確かめる
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<(string | null)[]>((resolve, reject) => {
            const request = indexedDB.open('kinari');
            request.onerror = () => {
              reject(new Error('IndexedDB を開けませんでした'));
            };
            request.onsuccess = () => {
              const all = request.result.transaction('tasks').objectStore('tasks').getAll();
              all.onsuccess = () => {
                resolve((all.result as { dueDate: string | null }[]).map((t) => t.dueDate));
                request.result.close();
              };
            };
          }),
      ),
    )
    .toEqual([dateFromToday(3)]);
  await page.waitForTimeout(500);
  const dialogs = await page.getByRole('dialog').allInnerTexts();
  expect({ errors, url: page.url(), dialogs: dialogs.map((t) => t.slice(0, 300)) }).toEqual({
    errors: [],
    url: expect.stringContaining('task=') as unknown,
    dialogs: [expect.stringContaining('タスクの設定') as unknown],
  });
  await expect(due(page)).toHaveValue(dateFromToday(3));
});

test('カードの右クリックメニューからも +1 できる', async ({ page }) => {
  await addTask(page, 'メニューで延ばす');
  await cardMenu(page, 'メニューで延ばす', '1 日延ばす（+1）');
  await openTask(page, 'メニューで延ばす');
  await expect(due(page)).toHaveValue(dateFromToday(1));
});
