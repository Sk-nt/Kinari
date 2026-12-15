import { expect, test, type Page } from '@playwright/test';
import { menu } from './menu';

test.use({ viewport: { width: 1280, height: 800 } });

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

function dateOnly(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function shortLabel(date: Date): string {
  return `${String(date.getMonth() + 1)}月${String(date.getDate())}日(${WEEKDAYS[date.getDay()] ?? ''})`;
}

async function addTask(page: Page, title: string) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await page.keyboard.type(title);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
}

const panel = (page: Page) => page.getByRole('dialog');
const list = (page: Page) => page.getByRole('table', { name: 'すべてのタスク' });

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test('期日がないと繰り返しは選べない', async ({ page }) => {
  await addTask(page, '期日なし');
  await list(page).getByRole('button', { name: '「期日なし」を開く' }).click();
  await expect(panel(page).getByLabel('繰り返し')).toBeDisabled();
  await expect(panel(page).getByText('期日を入れると設定できます')).toBeVisible();
});

test('毎週の繰り返しを完了にすると、次回分ができ、取り消すと消える', async ({ page }) => {
  const today = new Date();
  const nextWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);

  await addTask(page, '週次の振り返り');
  await list(page).getByRole('button', { name: '「週次の振り返り」を開く' }).click();
  await panel(page).getByLabel('期日', { exact: true }).fill(dateOnly(today));
  await panel(page)
    .getByLabel('繰り返し')
    .selectOption({ label: `毎週 ${WEEKDAYS[today.getDay()] ?? ''}` });
  await expect(panel(page).getByText(`次回分（${shortLabel(nextWeek)}）`)).toBeVisible();

  // 曜日を足せる（今日の曜日は 1 つだけなので外せない）
  await expect(
    panel(page).getByRole('button', { name: `${WEEKDAYS[today.getDay()] ?? ''}曜日` }),
  ).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(list(page).getByText(/繰り返し：毎週/)).toBeVisible();

  await list(page).getByRole('checkbox', { name: '「週次の振り返り」を完了にする' }).click();
  await expect(page.getByText(`次回分を作りました（${shortLabel(nextWeek)}）`)).toBeVisible();
  // 完了した方は「完了」へ移り、「すべてのタスク」には繰り返しの印のある次回分だけが残る
  await expect(
    list(page).getByRole('textbox', { name: '「週次の振り返り」のタイトル' }),
  ).toHaveCount(1);
  await expect(list(page).getByText(/繰り返し：毎週/)).toHaveCount(1);

  // 「完了」で未完了に戻すと、作った次回分は消える
  const nav = await menu(page);
  await nav.getByRole('link', { name: '完了', exact: true }).click();
  await page
    .getByRole('table', { name: '完了' })
    .getByRole('checkbox', { name: '「週次の振り返り」を未完了に戻す' })
    .click();
  await (await menu(page)).getByRole('link', { name: 'すべてのタスク' }).click();
  await expect(
    list(page).getByRole('textbox', { name: '「週次の振り返り」のタイトル' }),
  ).toHaveCount(1);
  await expect(list(page).getByText(/繰り返し：毎週/)).toHaveCount(1);
});
