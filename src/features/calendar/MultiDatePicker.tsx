import { addMonths, format, startOfMonth } from 'date-fns';
import { useState } from 'react';
import {
  CaretLeftIcon as ChevronLeft,
  CaretRightIcon as ChevronRight,
} from '../../components/icons';
import { calendarWeeks } from '../../domain/calendar';
import { WEEKDAY_LABELS } from '../../domain/recurrence';
import type { DateOnly } from '../../domain/types';
import { cx } from '../../lib/cx';
import { parseDateOnly, toDateOnly } from '../../lib/date';

const NAV_CLASS =
  'inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-paper-sunken hover:text-ink';

/**
 * 日付をいくつでも選べる小さなカレンダー（2026-12-17 の依頼。予定を「ほかの日にも作成」するとき）。
 * 押すたびに選ぶ・外すが切り替わる。base（開始日）は選べない印を付ける
 */
export function MultiDatePicker({
  base,
  selected,
  onChange,
}: {
  base: DateOnly;
  selected: readonly DateOnly[];
  onChange: (dates: DateOnly[]) => void;
}) {
  const [month, setMonth] = useState(() =>
    startOfMonth(base === '' ? new Date() : parseDateOnly(base)),
  );
  const weeks = calendarWeeks(toDateOnly(month), 'month');
  const chosen = new Set(selected);

  function toggle(date: DateOnly) {
    onChange(chosen.has(date) ? selected.filter((d) => d !== date) : [...selected, date].sort());
  }

  return (
    <div
      role="group"
      aria-label="ほかの日を選ぶカレンダー"
      className="w-fit rounded-lg border border-line bg-paper-raised p-2"
    >
      <div className="mb-1 flex items-center gap-1">
        <button
          type="button"
          aria-label="前の月"
          onClick={() => {
            setMonth((m) => addMonths(m, -1));
          }}
          className={NAV_CLASS}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </button>
        <p aria-live="polite" className="flex-1 text-center text-sm font-medium text-ink">
          {format(month, 'yyyy年M月')}
        </p>
        <button
          type="button"
          aria-label="次の月"
          onClick={() => {
            setMonth((m) => addMonths(m, 1));
          }}
          className={NAV_CLASS}
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      </div>
      <div
        aria-hidden="true"
        className="grid grid-cols-7 text-center text-[0.6875rem] text-ink-muted"
      >
        {WEEKDAY_LABELS.map((label) => (
          <span key={label} className="py-0.5">
            {label}
          </span>
        ))}
      </div>
      {weeks.map((week) => (
        <div key={week[0]} className="grid grid-cols-7 gap-0.5">
          {week.map((date) => {
            const day = parseDateOnly(date);
            const inMonth = day.getMonth() === month.getMonth();
            const isBase = date === base;
            const on = chosen.has(date);
            return (
              <button
                key={date}
                type="button"
                disabled={isBase}
                aria-pressed={isBase ? undefined : on}
                onClick={() => {
                  toggle(date);
                }}
                className={cx(
                  'inline-flex size-8 items-center justify-center rounded-full text-sm tabular-nums',
                  on
                    ? 'bg-ai-fill font-semibold text-on-ai-fill hover:bg-ai-fill-hover'
                    : isBase
                      ? 'cursor-default ring-2 ring-ai text-ink'
                      : inMonth
                        ? 'text-ink hover:bg-paper-sunken'
                        : 'text-ink-muted hover:bg-paper-sunken',
                )}
              >
                {/* 名前は「12月20日」（見えている数字と食い違わないよう、月と「日」は読み上げにだけ足す） */}
                <span className="sr-only">{`${String(day.getMonth() + 1)}月`}</span>
                {day.getDate()}
                <span className="sr-only">{isBase ? '日（開始日）' : '日'}</span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
