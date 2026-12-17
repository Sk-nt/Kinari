import { PlusIcon as Plus } from '../../components/icons';
import { ACCENT_BUTTON_CLASS, ACCENT_ROUND_BUTTON_CLASS } from '../../components/ui/accentButton';
import { cx } from '../../lib/cx';
import { openQuickAdd } from '../../state/quickAddStore';

/**
 * クイック追加を開く「新しいタスク」ボタン。サイドバーとページ内で同じ見た目にする
 * （Gmail の「作成」ボタンと同じ水色に黒い文字、影なし）
 */
export function AddTaskButton({
  className,
  onBeforeOpen,
  round = false,
}: {
  className?: string;
  /** 開く前にすること（スマホでサイドバーを閉じるなど） */
  onBeforeOpen?: () => void;
  /** 画面の右上に置く、＋だけの丸いボタンにする（中央の空の表示では文字つきのまま） */
  round?: boolean;
}) {
  if (round) {
    return (
      <button
        type="button"
        aria-label="新しいタスク"
        title="新しいタスク（Q）"
        onClick={() => {
          onBeforeOpen?.();
          openQuickAdd();
        }}
        className={cx(ACCENT_ROUND_BUTTON_CLASS, className)}
      >
        <Plus aria-hidden="true" />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => {
        onBeforeOpen?.();
        openQuickAdd();
      }}
      className={cx(ACCENT_BUTTON_CLASS, className)}
    >
      <Plus aria-hidden="true" className="size-4 shrink-0" />
      <span>新しいタスク</span>
    </button>
  );
}
