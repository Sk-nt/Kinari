import * as Dialog from '@radix-ui/react-dialog';
import type { ReactNode } from 'react';
import { PencilLineIcon as PencilLine, XIcon as X } from '../icons';

const ICON_BUTTON_CLASS =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-paper-sunken hover:text-ink';

/**
 * 予定・タスクを見るだけの小窓の見出し（2026-12-18 の依頼）。左に名前、右上に鉛筆（編集）と × （閉じる）。
 * Dialog.Content の中で使う
 */
export function DetailViewHeader({
  title,
  editLabel,
  onEdit,
}: {
  title: string;
  /** 鉛筆のボタンの読み上げの名前（例：「予定を編集」） */
  editLabel: string;
  onEdit: () => void;
}) {
  return (
    <div className="mb-4 flex items-start gap-2">
      <Dialog.Title className="min-w-0 flex-1 pt-1.5 text-lg font-semibold break-words text-ink">
        {title}
      </Dialog.Title>
      <button
        type="button"
        aria-label={editLabel}
        title="編集"
        onClick={onEdit}
        className={ICON_BUTTON_CLASS}
      >
        <PencilLine aria-hidden="true" className="size-5" />
      </button>
      <Dialog.Close asChild>
        <button type="button" aria-label="閉じる" title="閉じる" className={ICON_BUTTON_CLASS}>
          <X aria-hidden="true" className="size-5" />
        </button>
      </Dialog.Close>
    </div>
  );
}

/** 見るだけの小窓の 1 行（左に項目名、右に中身）。中身のない項目は、呼ぶ側で出さない */
export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] items-baseline gap-2 py-1.5">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="min-w-0 text-sm text-ink">{children}</dd>
    </div>
  );
}
