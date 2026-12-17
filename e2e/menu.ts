import type { Locator, Page } from '@playwright/test';

/**
 * サイドバー（PC の幅では左に常にある。スマホの幅では上のバーの「メニューを開く」の中）。
 * 見えていなければメニューを開いてから返す。リンクを押すとメニューは閉じる。
 * area の一覧（タスク・ノート）が出ていなければ、左端のアイコンで切り替える。
 *
 * メニューが開いているかは、ボタンの aria-expanded でも見る。メニューの中で開いた確認の小窓が閉じる途中は、
 * メニューが一瞬だけ読み上げの対象外になり、役割（navigation）では見つからないため
 */
export async function menu(page: Page, area: 'tasks' | 'notes' = 'tasks'): Promise<Locator> {
  const nav = page.getByRole('navigation', { name: 'メインメニュー' });
  // 画面が描かれるのを待ってから、サイドバーとメニューのボタンのどちらが見えているかを見る
  await page.locator('#main').waitFor();
  if (!(await nav.isVisible())) {
    const opened = page.locator('button[aria-label="メニューを開く"][aria-expanded="true"]');
    const toggle = page.getByRole('button', { name: 'メニューを開く' });
    if ((await opened.count()) === 0 && (await toggle.isVisible())) {
      await toggle.click();
    }
    await nav.waitFor();
  }
  // 一覧はいま開いている種類のものだけ出るので、違えば左端のアイコンで切り替える
  const heading = nav.getByRole('heading', {
    level: 2,
    name: area === 'notes' ? 'Notes' : 'Tasks',
    exact: true,
  });
  if (!(await heading.isVisible())) {
    await nav
      .getByRole('link', { name: area === 'notes' ? 'ノート' : 'タスク', exact: true })
      .click();
    await heading.waitFor();
  }
  return nav;
}

/**
 * 左端の ≡ のメニューから設定を開く。section を渡すと、設定のサイドパネルからその区分を開く
 * （設定は区分ごとに 1 つずつ開く。はじめは「アカウント」）
 */
export async function openSettings(page: Page, section?: string): Promise<void> {
  const nav = await menu(page);
  await nav.getByRole('button', { name: 'その他のメニュー' }).click();
  await page
    .getByRole('dialog', { name: 'その他のメニュー' })
    .getByRole('link', { name: '設定', exact: true })
    .click();
  await page.getByRole('heading', { level: 1, name: '設定' }).waitFor();
  if (section === undefined) return;
  const settingsNav = page.getByRole('navigation', { name: 'メインメニュー' });
  if (!(await settingsNav.isVisible())) {
    await page.getByRole('button', { name: 'メニューを開く' }).click();
  }
  await settingsNav.getByRole('link', { name: section, exact: true }).click();
  await page.getByRole('heading', { level: 2, name: section, exact: true }).waitFor();
}

/** メニューが開いていれば閉じる（中身を確かめたあと、ほかの所を操作する前に） */
export async function closeMenu(page: Page): Promise<void> {
  const drawer = page.getByRole('dialog', { name: 'メニュー' });
  if (await drawer.isVisible()) {
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'hidden' });
  }
}
