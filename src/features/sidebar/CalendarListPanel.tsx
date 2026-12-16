import { useState } from 'react';
import { PencilSimpleIcon as Pencil, PlusIcon as Plus } from '../../components/icons';
import { nextListColor } from '../../domain/calendarLists';
import type { CalendarList } from '../../domain/types';
import { COLOR_STYLES } from '../../lib/colors';
import { cx } from '../../lib/cx';
import { toggleListHidden, useHiddenListIds } from '../../state/hiddenLists';
import { useCalendarLists } from '../../state/liveData';
import { CalendarListDialog } from './CalendarListDialog';

/**
 * カレンダーのリスト（仕事・プライベートなど）。チェックを外すと、そのリストの予定・タスクを
 * カレンダーとクイックカレンダーに出さない（タスクの画面には効かない）
 */
export function CalendarListPanel({ headingClassName }: { headingClassName: string }) {
  const lists = useCalendarLists();
  const hidden = useHiddenListIds();
  // undefined = 閉じている、null = 新しく作る
  const [editing, setEditing] = useState<CalendarList | null | undefined>(undefined);
  const data = lists.status === 'ready' ? lists.data : [];

  return (
    <section aria-labelledby="sidebar-calendar-lists-heading" className="space-y-1">
      <div className="flex items-center justify-between pr-1">
        <h3 id="sidebar-calendar-lists-heading" className={headingClassName}>
          リスト
        </h3>
        <button
          type="button"
          aria-label="リストを作成"
          title="リストを作成"
          onClick={() => {
            setEditing(null);
          }}
          className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-paper hover:text-ink"
        >
          <Plus aria-hidden="true" className="size-4" />
        </button>
      </div>
      <ul className="space-y-0.5">
        {data.map((list) => (
          <li key={list.id} className="flex items-center gap-1">
            <label className="flex min-h-9 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm text-ink hover:bg-paper-sunken">
              <input
                type="checkbox"
                checked={!hidden.includes(list.id)}
                onChange={() => {
                  toggleListHidden(list.id);
                }}
                className="size-4 shrink-0"
              />
              <span
                aria-hidden="true"
                className={cx('size-2.5 shrink-0 rounded-full', COLOR_STYLES[list.color].bar)}
              />
              <span className="truncate">{list.name}</span>
            </label>
            <button
              type="button"
              aria-label={`「${list.name}」を編集`}
              title="編集"
              onClick={() => {
                setEditing(list);
              }}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-paper-sunken hover:text-ink"
            >
              <Pencil aria-hidden="true" className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <CalendarListDialog
        open={editing !== undefined}
        onOpenChange={(open) => {
          if (!open) setEditing(undefined);
        }}
        list={editing ?? null}
        initialColor={nextListColor(data)}
      />
    </section>
  );
}
