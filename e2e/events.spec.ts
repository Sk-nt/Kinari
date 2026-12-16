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

function iso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const dialog = (page: Page) => page.getByRole('dialog', { name: /予定を(作成|編集)/ });

async function openCalendar(page: Page) {
  await page.goto('./');
  await page
    .getByRole('navigation', { name: 'メインメニュー' })
    .getByRole('link', { name: 'カレンダー', exact: true })
    .click();
  await expect(page.getByRole('button', { name: '予定を作成' }).first()).toBeVisible();
}

test('予定を作って週・月で見て、変えて、消して元に戻せる', async ({ page }) => {
  await openCalendar(page);
  await page.getByRole('main').getByRole('button', { name: '予定を作成' }).click();
  await dialog(page).getByRole('textbox', { name: 'タイトル' }).fill('定例');
  await dialog(page).getByLabel('開始日').fill(iso(0));
  await dialog(page).getByLabel('開始時刻').fill('10:00');
  await dialog(page).getByLabel('終了時刻').fill('11:30');
  await dialog(page).getByLabel('繰り返し').selectOption({ index: 3 });
  await dialog(page).getByRole('button', { name: '保存' }).click();
  await expect(dialog(page)).toBeHidden();
  // 保存の通知は出さない（カレンダーに出ることで分かる）
  await expect(page.getByText('予定「定例」を追加しました')).toHaveCount(0);

  // 週の表示：時刻の欄に置かれる
  const block = page.getByRole('button', { name: '定例、10:00〜11:30' });
  await expect(block).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'カレンダー' })).toBeAttached();
  await expectAccessible(page, 'カレンダーの週');

  // 毎週の繰り返しなので、次の月の表示では何回も出る
  await page.getByRole('button', { name: '月', exact: true }).click();
  await page.getByRole('button', { name: '次の月' }).click();
  await expect(page.getByRole('button', { name: /^定例、/ }).nth(3)).toBeVisible();

  // 押すと編集の小窓。時刻を変えて保存
  await page.getByRole('button', { name: '今日' }).click();
  await page.getByRole('button', { name: '週', exact: true }).click();
  await block.click();
  await expect(dialog(page)).toHaveAccessibleName('予定を編集');
  await dialog(page).getByLabel('終了時刻').fill('12:00');
  await dialog(page).getByRole('button', { name: '保存' }).click();
  await expect(page.getByRole('button', { name: '定例、10:00〜12:00' })).toBeVisible();

  // 終わりが始まりより前なら保存できない
  await page.getByRole('button', { name: '定例、10:00〜12:00' }).click();
  await dialog(page).getByLabel('終了時刻').fill('09:00');
  await dialog(page).getByRole('button', { name: '保存' }).click();
  await expect(dialog(page).getByRole('alert')).toContainText('終了時刻');

  // 消して、元に戻す
  await dialog(page).getByRole('button', { name: '削除' }).click();
  await expect(page.getByRole('button', { name: /^定例、/ })).toHaveCount(0);
  await page.getByRole('button', { name: '元に戻す' }).click();
  await expect(page.getByRole('button', { name: '定例、10:00〜12:00' })).toBeVisible();

  // リロードしても残る
  await page.reload();
  await expect(page.getByRole('button', { name: '定例、10:00〜12:00' })).toBeVisible();
});

test('空いた時間をドラッグすると、その時間の予定を作れる', async ({ page }) => {
  await openCalendar(page);
  await page.getByRole('button', { name: '日', exact: true }).click();
  const column = page.getByRole('group', { name: `${iso(0)} の時刻の予定` });
  const box = await column.boundingBox();
  if (box === null) throw new Error('時刻の欄が見つかりません');
  // 1 時間 48px。9:00〜10:30 をドラッグする
  const top = box.y;
  await page.mouse.move(box.x + box.width / 2, top + 9 * 48 + 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, top + 10.5 * 48, { steps: 6 });
  await page.mouse.up();
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page).getByLabel('開始時刻')).toHaveValue('09:00');
  await expect(dialog(page).getByLabel('終了時刻')).toHaveValue('10:30');
  await dialog(page).getByRole('textbox', { name: 'タイトル' }).fill('集中');
  await dialog(page).getByRole('button', { name: '保存' }).click();
  await expect(page.getByRole('button', { name: '集中、09:00〜10:30' })).toBeVisible();
});

test('日付のある未完了のタスクもカレンダーに出る', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  const add = page.getByRole('dialog', { name: 'タスクを追加' });
  await add.getByRole('textbox', { name: 'タイトル', exact: true }).fill('請求書を送る');
  await add.getByLabel('期日', { exact: true }).fill(iso(0));
  await add.getByRole('button', { name: '追加する' }).click();
  await expect(add).toBeHidden();

  await page
    .getByRole('navigation', { name: 'メインメニュー' })
    .getByRole('link', { name: 'カレンダー', exact: true })
    .click();
  const chip = page.getByRole('button', { name: 'タスク「請求書を送る」' });
  await expect(chip).toBeVisible();
  await chip.click();
  await expect(page).toHaveURL(/task=/);
});
