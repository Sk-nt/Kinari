import type { Locator, Page } from '@playwright/test';

/**
 * サイドバー（どの画面の幅でも、上のバーの「メニューを開く」の中にある）。
 * 閉じていれば開いてから返す。リンクを押すとメニューは閉じる
 */
export async function menu(page: Page): Promise<Locator> {
  const nav = page.getByRole('navigation', { name: 'メインメニュー' });
  if (!(await nav.isVisible())) {
    const button = page.getByRole('button', { name: 'メニューを開く' });
    await button.click();
    await nav.waitFor();
  }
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
