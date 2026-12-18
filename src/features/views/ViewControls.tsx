import { cx } from '../../lib/cx';
import { useDisplayPrefs } from '../../state/displayPrefs';
import type { TaskLayout } from '../../state/displayPrefsSchema';

// 文字だけで並べる（2026-12-18 の依頼でアイコンを外した）
const LAYOUTS: { value: TaskLayout; label: string }[] = [
  { value: 'board', label: 'ボード' },
  { value: 'calendar', label: 'カレンダー' },
  { value: 'timeline', label: 'タイムライン' },
];

/**
 * 表示形式（ボード／カレンダー／タイムライン）の切り替え。セグメンテッドコントロール
 * （2026-12-18 の依頼で、下線のタブから変えた）。くぼんだ台の上に、選んでいる 1 つだけ白い札を浮かせる
 */
export function LayoutSwitcher({
  value,
  onChange,
}: {
  value: TaskLayout;
  onChange: (layout: TaskLayout) => void;
}) {
  return (
    <div
      role="group"
      aria-label="表示形式"
      className="inline-flex shrink-0 gap-0.5 rounded-lg bg-paper-sunken p-0.5 ring-1 ring-line"
    >
        {LAYOUTS.map(({ value: layout, label }) => {
          const selected = value === layout;
          return (
            <button
              key={layout}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                onChange(layout);
              }}
              className={cx(
                'inline-flex min-h-8 shrink-0 items-center rounded-md px-3 text-sm transition-colors',
                selected
                  ? 'bg-paper-raised font-medium text-ink shadow-sm ring-1 ring-line'
                  : 'text-ink-muted hover:bg-paper-raised/60 hover:text-ink',
              )}
            >
              {label}
            </button>
          );
        })}
    </div>
  );
}

/**
 * タスクの画面の見出しの右（丸い＋の左）に置く、表示形式の切り替え（2026-12-18 の依頼で上のバーから移した）。
 * 選んだ表示形式は、すべてのタスク・期限切れ・完了・プロジェクトで共通
 */
export function TaskLayoutSwitcher() {
  const prefs = useDisplayPrefs();
  return (
    <LayoutSwitcher
      value={prefs.layout ?? 'board'}
      onChange={(layout) => {
        prefs.setLayout(layout);
      }}
    />
  );
}
