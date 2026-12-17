import type { MouseEvent } from 'react';

/**
 * ダブルクリックで開くカードで、2 回目の押し下げによる文字の選択（単語が青くなる）を止める。
 * 1 回目は止めないので、ドラッグでの文字選択やドラッグ＆ドロップはこれまでどおり。
 * ドラッグ（dnd-kit）が付ける onMouseDown を上書きしないよう、onMouseDownCapture で使う
 */
export function preventDoubleClickSelection(event: MouseEvent): void {
  if (event.detail > 1) event.preventDefault();
}
