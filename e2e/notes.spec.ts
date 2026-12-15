import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectAccessible(page: Page, screen: string) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const problems = results.violations.map(
    (violation) =>
      `${violation.id} ${violation.help} → ${violation.nodes
        .slice(0, 3)
        .map((node) => node.target.join(' '))
        .join(' | ')}`,
  );
  expect(problems, `${screen}でアクセシビリティの問題が見つかりました`).toEqual([]);
}

const nav = (page: Page) => page.getByRole('navigation', { name: 'メインメニュー' });

async function addTask(page: Page, title: string) {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const dialog = page.getByRole('dialog', { name: 'タスクを追加' });
  await page.keyboard.type(title);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
}

async function nameFolder(page: Page, dialogName: string, name: string) {
  const dialog = page.getByRole('dialog', { name: dialogName });
  await dialog.getByLabel('フォルダ名').fill(name);
  await dialog.getByRole('button', { name: '追加する' }).click();
  await expect(dialog).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('タスクはまだありません')).toBeVisible();
});

test('フォルダの中にフォルダを作り、ノートを書いてタスクと紐づけられる', async ({ page }) => {
  await addTask(page, '見積もり');

  // フォルダ「仕事」と、その中の「会議」
  await nav(page).getByRole('button', { name: 'フォルダを追加' }).click();
  await nameFolder(page, 'フォルダを追加', '仕事');
  await nav(page).getByRole('link', { name: /^仕事/ }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'フォルダを追加' }).click();
  await nameFolder(page, '「仕事」の中にフォルダを追加', '会議');

  await nav(page).getByRole('link', { name: /^会議/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: '会議' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'フォルダの場所' })).toContainText('仕事');
  await expectAccessible(page, 'フォルダの画面');

  // ノートを作る：タイトルにすぐ入力できる
  await page.getByRole('button', { name: '新しいノート' }).first().click();
  const title = page.getByRole('textbox', { name: 'ノートのタイトル' });
  await expect(title).toBeFocused();
  await page.keyboard.type('定例の議事録');
  await page.keyboard.press('Enter');
  await page.getByRole('textbox', { name: '本文（Markdown）' }).fill('# 議題\n- 予算');
  await page.getByRole('button', { name: 'プレビュー' }).click();
  await expect(page.getByRole('heading', { name: '議題' })).toBeVisible();

  // タスクを名前で探して紐づける
  await page.getByRole('searchbox', { name: '紐づけるタスクを探す' }).fill('見積');
  await page.getByRole('button', { name: '「見積もり」を紐づける' }).click();
  const linked = page.getByRole('list', { name: '関連タスク' });
  await expect(linked.getByRole('button', { name: '見積もり', exact: true })).toBeVisible();
  await expectAccessible(page, 'ノートの画面');

  // リロードしても残る
  await page.reload();
  await expect(title).toHaveValue('定例の議事録');
  await expect(linked.getByRole('button', { name: '見積もり', exact: true })).toBeVisible();

  // タスクの詳細パネルにも「関連ノート」として出て、押すとノートに戻る
  await linked.getByRole('button', { name: '見積もり', exact: true }).click();
  const panel = page.getByRole('dialog');
  await panel
    .getByRole('list', { name: '関連ノート' })
    .getByRole('link', { name: '定例の議事録' })
    .click();
  await expect(panel).toBeHidden();
  await expect(title).toHaveValue('定例の議事録');
});

test('フォルダを消すと、中のノートは残ってフォルダなしになる', async ({ page }) => {
  await nav(page).getByRole('button', { name: 'フォルダを追加' }).click();
  await nameFolder(page, 'フォルダを追加', '一時');
  await nav(page).getByRole('link', { name: /^一時/ }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'ノートを追加' }).click();
  // ノートが開いてタイトル欄にフォーカスが来てから打つ
  await expect(page.getByRole('textbox', { name: 'ノートのタイトル' })).toBeFocused();
  await page.keyboard.type('残したいメモ');
  await page.keyboard.press('Enter');
  await expect(nav(page).getByRole('link', { name: /^一時\s*（ノート\s*1\s*件）$/ })).toBeVisible();

  await nav(page).getByRole('link', { name: /^一時/ }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: '削除' }).click();
  const confirm = page.getByRole('alertdialog');
  await expect(confirm).toContainText('中のノート 1 件は消さずに');
  await confirm.getByRole('button', { name: '削除する' }).click();

  await expect(nav(page).getByRole('link', { name: /^一時/ })).toHaveCount(0);
  await nav(page)
    .getByRole('link', { name: /^すべてのノート/ })
    .click();
  await expect(page.getByRole('list', { name: 'すべてのノートのノート' })).toContainText(
    '残したいメモ',
  );
});

test('タスクの詳細パネルから、紐づいたノートを作れる', async ({ page }) => {
  await addTask(page, '旅行の計画');
  await page
    .getByRole('table', { name: 'すべてのタスク' })
    .getByRole('button', { name: '「旅行の計画」を開く' })
    .click();
  await page.getByRole('dialog').getByRole('button', { name: 'ノートを作る' }).click();
  await expect(page.getByRole('textbox', { name: 'ノートのタイトル' })).toBeFocused();
  await page.keyboard.type('持ち物リスト');
  await page.keyboard.press('Enter');
  await expect(
    page
      .getByRole('list', { name: '関連タスク' })
      .getByRole('button', { name: '旅行の計画', exact: true }),
  ).toBeVisible();

  // コマンドパレットからも探せる
  await page.keyboard.press('Control+k');
  const palette = page.getByRole('dialog', { name: 'コマンドパレット' });
  await palette.getByRole('combobox').fill('持ち物');
  await expect(palette.getByRole('option', { name: /持ち物リスト/ })).toBeVisible();
});
