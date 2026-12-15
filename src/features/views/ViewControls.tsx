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

/** 表示形式（ボード／カレンダー／タイムライン）の切り替え。画面上部のタブ */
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
      className="-mb-px flex w-full justify-[safe_center] gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {LAYOUTS.map(({ value: layout, label, icon: Icon }) => (
        <button
          key={layout}
          type="button"
          aria-pressed={value === layout}
          onClick={() => {
            onChange(layout);
          }}
          className={cx(
            '-mb-px inline-flex min-h-9 shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm transition-colors',
            value === layout
              ? 'border-ai font-medium text-ink'
              : 'border-transparent text-ink-muted hover:border-line hover:text-ink',
          )}
        >
          <Icon aria-hidden="true" className="size-4" />
          {label}
        </button>
      ))}
    </div>
  );
}
