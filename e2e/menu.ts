import type { Locator, Page } from '@playwright/test';

/**
 * サイドバー（PC の幅では左に常にある。スマホの幅では上のバーの「メニューを開く」の中）。
 * 見えていなければメニューを開いてから返す。リンクを押すとメニューは閉じる。
 *
 * メニューが開いているかは、ボタンの aria-expanded でも見る。メニューの中で開いた確認の小窓が閉じる途中は、
 * メニューが一瞬だけ読み上げの対象外になり、役割（navigation）では見つからないため
 */
export async function menu(page: Page): Promise<Locator> {
  const nav = page.getByRole('navigation', { name: 'メインメニュー' });
  // 画面が描かれるのを待ってから、サイドバーとメニューのボタンのどちらが見えているかを見る
  await page.locator('#main').waitFor();
  if (await nav.isVisible()) return nav;
  const opened = page.locator('button[aria-label="メニューを開く"][aria-expanded="true"]');
  const toggle = page.getByRole('button', { name: 'メニューを開く' });
  if ((await opened.count()) === 0 && (await toggle.isVisible())) {
    await toggle.click();
  }
  await nav.waitFor();
  return nav;
}

/** メニューが開いていれば閉じる（中身を確かめたあと、ほかの所を操作する前に） */
export async function closeMenu(page: Page): Promise<void> {
  const drawer = page.getByRole('dialog', { name: 'メニュー' });
  if (await drawer.isVisible()) {
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'hidden' });
  }
}
