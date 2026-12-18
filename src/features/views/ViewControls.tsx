import {
  CalendarDotsIcon as CalendarDays,
  CardsIcon as Columns3,
  AlignLeftIcon as ChartGantt,
} from '../../components/icons';
import { cx } from '../../lib/cx';
import type { TaskLayout } from '../../state/displayPrefsSchema';

const LAYOUTS: { value: TaskLayout; label: string; icon: typeof Columns3 }[] = [
  { value: 'board', label: 'ボード', icon: Columns3 },
  { value: 'calendar', label: 'カレンダー', icon: CalendarDays },
  { value: 'timeline', label: 'タイムライン', icon: ChartGantt },
];

/**
 * 表示形式（ボード／カレンダー／タイムライン）の切り替え。画面上部のセグメンテッドコントロール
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
    // 狭い画面ではみ出したら、横にスクロールできる（スクロールバーは出さない）。
    // 枠の線とフォーカスの輪が切れないよう、まわりに少し余白をとる
    <div className="flex w-full justify-[safe_center] overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div
        role="group"
        aria-label="表示形式"
        className="inline-flex shrink-0 gap-0.5 rounded-lg bg-paper-sunken p-0.5 ring-1 ring-line"
      >
        {LAYOUTS.map(({ value: layout, label, icon: Icon }) => {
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
                'inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm transition-colors',
                selected
                  ? 'bg-paper-raised font-medium text-ink shadow-sm ring-1 ring-line'
                  : 'text-ink-muted hover:bg-paper-raised/60 hover:text-ink',
              )}
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
