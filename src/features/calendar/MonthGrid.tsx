import { calendarWeeks, layoutSpans, type SpanLayout } from '../../domain/calendar';
import { occurrencesBetween } from '../../domain/events';
import { taskTime } from '../../domain/agenda';
import { WEEKDAY_LABELS } from '../../domain/recurrence';
import type { CalendarEvent, DateOnly, Task } from '../../domain/types';
import { parseDateOnly } from '../../lib/date';
import { cx } from '../../lib/cx';
import { useState } from 'react';
import { useCalendarSettings } from '../../state/liveData';
import { DEFAULT_CALENDAR_SETTINGS, holidayName } from '../../domain/workdays';
import { EventChip, TaskChip } from './CalendarChip';
import { DayListDialog } from './DayListDialog';
import {
  multiDaySpans,
  singleDayOccurrences,
  singleDayTasks,
  type CalendarItem,
} from './spanItems';

/** 帯 1 段の高さ（予定・タスクの 1 行と同じ） */
const LANE_CLASS = 'relative h-5 shrink-0';
/** マスの左右の余白（p-1 で 4px ずつ）と右の線（1px）。帯を次のマスへ伸ばすときに足す */
const CELL_GAP_PX = 9;

/** 何日かにまたがる帯。始まりのマスに置き、横幅を続く日の数だけ伸ばす */
function SpanBar({
  span,
  onOpenTask,
}: {
  span: SpanLayout<CalendarItem>;
  onOpenTask: (id: string) => void;
}) {
  const days = span.endColumn - span.startColumn + 1;
  const edges = cx(
    span.continuesBefore && 'rounded-l-none',
    span.continuesAfter && 'rounded-r-none',
  );
  return (
    <div
      className="absolute inset-y-0 left-0 z-10"
      style={{ width: `calc(${String(days * 100)}% + ${String((days - 1) * CELL_GAP_PX)}px)` }}
    >
      {span.item.kind === 'event' ? (
        <EventChip occurrence={span.item.occurrence} className={edges} />
      ) : (
        <TaskChip task={span.item.task} onOpen={onOpenTask} className={edges} />
      )}
    </div>
  );
}

/** 1 マスに出す数（それより多ければ「ほか N 件」） */
const MAX_ITEMS = 3;

/**
 * 月の表示。日付のマスに、その日の予定とタスクを並べる。何日かにまたがる予定・タスクは、
 * 週ごとに段をそろえて 1 本の帯にする（2026-12-17。前は日ごとに別のものとして並べていた）。
 * マスの空いた所（か「ほか N 件」）を押すと、その日の予定とタスクの一覧を小窓で出す（2026-12-17 の依頼。
 * 前は終日の予定を作っていた。予定は一覧の「この日に予定を作成」で作る）
 */
export function MonthGrid({
  anchor,
  today,
  events,
  tasks,
  onOpenTask,
}: {
  anchor: DateOnly;
  today: DateOnly;
  events: readonly CalendarEvent[];
  tasks: readonly Task[];
  onOpenTask: (id: string) => void;
}) {
  const [listDay, setListDay] = useState<DateOnly | null>(null);
  const weeks = calendarWeeks(anchor, 'month');
  const first = weeks[0]?.[0] ?? anchor;
  const last = weeks.at(-1)?.[6] ?? anchor;
  const live = useCalendarSettings();
  const settings = live.status === 'ready' ? live.data : DEFAULT_CALENDAR_SETTINGS;
  const occurrences = occurrencesBetween(events, first, last, settings);
  const month = parseDateOnly(anchor).getMonth();

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg ring-1 ring-line">
      <div className="grid grid-cols-7 border-b border-line bg-paper-sunken text-center text-xs text-ink-muted">
        {WEEKDAY_LABELS.map((label) => (
          <div key={label} className="py-1.5">
            {label}
          </div>
        ))}
      </div>
      <div
        role="grid"
        aria-label="月のカレンダー"
        className="grid min-h-0 flex-1 auto-rows-fr overflow-y-auto"
      >
        {weeks.map((week) => {
          const spans = layoutSpans(week, multiDaySpans(occurrences, tasks));
          const lanes = spans.reduce((max, span) => Math.max(max, span.lane + 1), 0);
          // 祝日の名前の行は、その週に祝日があれば全部のマスに同じ高さで取る。
          // 取らないと、祝日のマスだけ帯の段が下にずれ、隣のマスから伸びた帯が祝日の名前に重なって隠れる
          const weekHasHoliday = week.some((d) => holidayName(d, settings) !== null);
          return (
            <div
              key={week[0]}
              role="row"
              className="grid min-h-24 grid-cols-7 border-b border-line last:border-b-0"
            >
              {week.map((date, column) => {
                const dayEvents = singleDayOccurrences(occurrences, date);
                const dayTasks = [
                  ...singleDayTasks(tasks, date),
                  ...tasks.filter((task) => taskTime(task)?.date === date),
                ];
                const singles = dayEvents.length + dayTasks.length;
                // 帯の段のぶんだけ、1 日だけのものを出す数を減らす
                const room = Math.max(0, MAX_ITEMS - lanes);
                const shownEvents = dayEvents.slice(0, room);
                const shownTasks = dayTasks.slice(0, Math.max(0, room - shownEvents.length));
                const hidden = singles - shownEvents.length - shownTasks.length;
                const day = parseDateOnly(date);
                const holiday = holidayName(date, settings);
                return (
                  <div
                    key={date}
                    role="gridcell"
                    onClick={() => {
                      setListDay(date);
                    }}
                    className={cx(
                      'flex min-w-0 cursor-pointer flex-col gap-0.5 border-r border-line p-1 last:border-r-0 hover:bg-paper-sunken/60',
                      day.getMonth() !== month && 'bg-paper-sunken/40',
                    )}
                  >
                    {/* マスの名前は中身の文字から決まる（見えている文字と食い違わないよう aria-label は付けない）。
                        先頭で「12月17日」と読み、見た目の日付の数字は読まない */}
                    <span className="sr-only">{`${String(day.getMonth() + 1)}月${String(day.getDate())}日`}</span>
                    <span
                      aria-hidden="true"
                      className={cx(
                        'mx-auto flex size-6 items-center justify-center rounded-full text-xs',
                        date === today
                          ? 'bg-ai-fill font-semibold text-on-ai-fill'
                          : day.getMonth() === month
                            ? 'text-ink'
                            : 'text-ink-muted',
                      )}
                    >
                      {day.getDate()}
                    </span>
                    {weekHasHoliday && (
                      <span className="block h-4 shrink-0 truncate px-1 text-center text-[0.6875rem] leading-4 text-red-700">
                        {holiday}
                      </span>
                    )}
                    {/* 帯の段。帯はその週で始まるマスに置いて右へ伸ばし、ほかのマスは同じ高さを空けておく */}
                    {Array.from({ length: lanes }, (_, lane) => {
                      const span = spans.find(
                        (item) => item.lane === lane && item.startColumn === column,
                      );
                      return (
                        <div key={`lane-${String(lane)}`} className={LANE_CLASS}>
                          {span && <SpanBar span={span} onOpenTask={onOpenTask} />}
                        </div>
                      );
                    })}
                    {shownEvents.map((occurrence) => (
                      <EventChip
                        key={`${occurrence.event.id}-${occurrence.startDate}`}
                        occurrence={occurrence}
                      />
                    ))}
                    {shownTasks.map((task) => (
                      <TaskChip key={task.id} task={task} onOpen={onOpenTask} />
                    ))}
                    {hidden > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setListDay(date);
                        }}
                        className="rounded px-1.5 text-left text-xs text-ink-muted hover:bg-paper-sunken hover:text-ink"
                      >
                        {`ほか ${String(hidden)} 件`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <DayListDialog
        date={listDay}
        occurrences={occurrences}
        tasks={tasks}
        onOpenTask={onOpenTask}
        onClose={() => {
          setListDay(null);
        }}
      />
    </div>
  );
}
