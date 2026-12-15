import type { Locator, Page } from '@playwright/test';

/**
 * サイドバー（どの画面の幅でも、上のバーの「メニューを開く」の中にある）。
 * 閉じていれば開いてから返す。リンクを押すとメニューは閉じる
 */
export async function menu(page: Page): Promise<Locator> {
  const nav = page.getByRole('navigation', { name: 'メインメニュー' });
  if (!(await nav.isVisible())) {
    const button = page.getByRole('button', { name: 'メニューを開く' });
    try {
      await button.waitFor({ timeout: 5000 });
    } catch {
      // 一時的な調査用：ボタンが見つからないときの画面の状態を書き出す
      const state = await page.evaluate(() => ({
        url: location.href,
        bodyPointer: document.body.style.pointerEvents,
        hidden: [...document.querySelectorAll('[aria-hidden="true"], [data-aria-hidden="true"]')]
          .filter((el) => el.parentElement === document.body)
          .map((el) => el.tagName + '.' + el.className.toString().slice(0, 40)),
        dialogs: [
          ...document.querySelectorAll('[role="dialog"], [role="alertdialog"], [role="menu"]'),
        ].map(
          (el) =>
            `${el.getAttribute('role') ?? ''}:${el.getAttribute('aria-label') ?? el.textContent?.slice(0, 30) ?? ''}:${el.getAttribute('data-state') ?? ''}`,
        ),
        navs: document.querySelectorAll('nav[aria-label="メインメニュー"]').length,
        buttons: document.querySelectorAll('button[aria-label="メニューを開く"]').length,
        active: document.activeElement?.outerHTML.slice(0, 80),
      }));
      throw new Error(`メニューを開くボタンが見つからない: ${JSON.stringify(state)}`);
    }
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
