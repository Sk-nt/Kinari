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
      await button.click({ timeout: 5000 });
      await nav.waitFor({ timeout: 5000 });
    } catch (error) {
      // 一時的な調査用
      const state = await page.evaluate(() => ({
        url: location.href,
        bodyPointer: document.body.style.pointerEvents,
        bodyChildren: [...document.body.children].map((el) =>
          [
            el.tagName,
            el.getAttribute('aria-hidden'),
            el.getAttribute('role'),
            el.getAttribute('data-state'),
          ].join(':'),
        ),
        active: document.activeElement?.outerHTML.slice(0, 60),
      }));
      throw new Error(
        `メニューを開けない: ${JSON.stringify(state)} / ${String(error).slice(0, 300)}`,
        {
          cause: error,
        },
      );
    }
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
