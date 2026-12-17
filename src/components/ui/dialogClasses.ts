/**
 * 予定とタスクを編集する小窓（画面の中央）。2 つの幅をそろえる（2026-12-17 の依頼）。
 * 中は「見出し → スクロールする入力欄 → 下に固定したボタン」の縦の並び
 */
export const EDIT_DIALOG_CLASS =
  'fixed top-1/2 left-1/2 z-50 flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-paper p-5 shadow-2xl ring-1 ring-line focus:outline-none sm:p-6';

/** 小窓の見出し（「予定を編集」「タスクを編集」） */
export const EDIT_DIALOG_TITLE_CLASS = 'mb-4 text-base font-semibold text-ink';

/** 小窓のタイトルの入力欄（下線だけ） */
export const EDIT_DIALOG_NAME_INPUT_CLASS =
  'min-h-11 w-full border-b border-line bg-transparent px-1 text-lg text-ink outline-none focus:border-ai';

/** 小窓の下に固定するボタンの段 */
export const EDIT_DIALOG_FOOTER_CLASS =
  'mt-3 flex shrink-0 items-center gap-2 border-t border-line pt-3';
