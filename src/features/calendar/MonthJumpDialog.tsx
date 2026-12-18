import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useId, useRef, useState } from 'react';
import {
  CalendarBlankIcon as CalendarIcon,
  CaretDownIcon as CaretDown,
  XIcon as X,
} from '../../components/icons';
import type { DateOnly } from '../../domain/types';
import { cx } from '../../lib/cx';

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);
/** 年の選択肢：今の年の前後 10 年（表示中の年がそれより外なら、その年まで広げる） */
const YEAR_RANGE = 10;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * 月の表示で、年と月を選んでその月へ一気に移る小窓（2026-12-18 の依頼）。
 * 上で年を選び、下の 1〜12 月のボタンを押すと移って閉じる
 */
export function MonthJumpDialog({
  anchor,
  today,
  onJump,
}: {
  /** いま表示している日（この年・月を初めに選んでおく） */
  anchor: DateOnly;
  today: DateOnly;
  /** 選んだ月の 1 日 */
  onJump: (date: DateOnly) => void;
}) {
  const [open, setOpen] = useState(false);
  const shownYear = Number(anchor.slice(0, 4));
  const shownMonth = Number(anchor.slice(5, 7));
  const thisYear = Number(today.slice(0, 4));
  const thisMonth = Number(today.slice(5, 7));
  const [year, setYear] = useState(shownYear);
  // 年を選ぶ一覧を出しているか（出している間は、月のボタンの代わりに年の一覧を出す）
  const [pickingYear, setPickingYear] = useState(false);
  const yearListId = useId();
  const from = Math.min(thisYear - YEAR_RANGE, shownYear);
  const to = Math.max(thisYear + YEAR_RANGE, shownYear);
  const years = Array.from({ length: to - from + 1 }, (_, index) => from + index);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        // 開くたびに、いま表示している年から選び始める
        if (next) {
          setYear(shownYear);
          setPickingYear(false);
        }
        setOpen(next);
      }}
    >
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="年と月を選んで移動"
          title="年と月を選んで移動"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-paper-sunken hover:text-ink"
        >
          <CalendarIcon aria-hidden="true" className="size-5" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-paper p-5 shadow-2xl ring-1 ring-line focus:outline-none"
        >
          <div className="mb-4 flex items-center gap-2">
            <Dialog.Title className="min-w-0 flex-1 text-base font-semibold text-ink">
              年と月を選ぶ
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="閉じる"
                title="閉じる"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-paper-sunken hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </Dialog.Close>
          </div>
          {/* 年は、押すと縦の一覧を出して選ぶ（タスクの時刻を選ぶときのような形。2026-12-18 の依頼） */}
          <button
            type="button"
            aria-expanded={pickingYear}
            aria-controls={pickingYear ? yearListId : undefined}
            aria-label={`${String(year)}年（年を選ぶ）`}
            onClick={() => {
              setPickingYear((value) => !value);
            }}
            className="mb-3 inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-base font-semibold text-ink hover:bg-paper-sunken"
          >
            {`${String(year)}年`}
            <CaretDown
              aria-hidden="true"
              className={cx('size-4 text-ink-muted', pickingYear && 'rotate-180')}
            />
          </button>
          {pickingYear ? (
            <YearList
              id={yearListId}
              years={years}
              selected={year}
              thisYear={thisYear}
              onPick={(value) => {
                setYear(value);
                setPickingYear(false);
              }}
            />
          ) : (
            <ul aria-label={`${String(year)}年の月`} className="grid h-34 grid-cols-4 gap-2">
              {MONTHS.map((month) => {
                const shown = year === shownYear && month === shownMonth;
                const current = year === thisYear && month === thisMonth;
                return (
                  <li key={month}>
                    <button
                      type="button"
                      aria-current={shown ? 'date' : undefined}
                      onClick={() => {
                        onJump(`${String(year)}-${pad(month)}-01`);
                        setOpen(false);
                      }}
                      className={cx(
                        'min-h-10 w-full rounded-md text-sm hover:bg-paper-sunken',
                        // 表示している月は塗り、今月は青い枠で分かるようにする
                        shown
                          ? 'bg-ai-fill font-medium text-on-ai-fill hover:bg-ai-fill-hover'
                          : 'text-ink',
                        current && !shown && 'ring-1 ring-ai',
                      )}
                    >
                      {`${String(month)}月`}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** 年の縦の一覧。開いたら選んでいる年を真ん中に出し、押すと選ぶ */
function YearList({
  id,
  years,
  selected,
  thisYear,
  onPick,
}: {
  id: string;
  years: readonly number[];
  selected: number;
  thisYear: number;
  onPick: (year: number) => void;
}) {
  const selectedRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'center' });
    selectedRef.current?.focus();
  }, []);
  return (
    <ul
      id={id}
      aria-label="年"
      // 月のボタンと同じ高さにして、年の一覧を出しても小窓の大きさを変えない（2026-12-18 の依頼）
      className="h-34 overflow-y-auto rounded-md py-1 ring-1 ring-line"
    >
      {years.map((value) => (
        <li key={value}>
          <button
            type="button"
            ref={value === selected ? selectedRef : undefined}
            aria-current={value === selected ? 'true' : undefined}
            onClick={() => {
              onPick(value);
            }}
            className={cx(
              'min-h-9 w-full px-3 text-center text-sm tabular-nums hover:bg-paper-sunken',
              value === selected
                ? 'bg-ai-fill font-medium text-on-ai-fill hover:bg-ai-fill-hover'
                : value === thisYear
                  ? 'font-medium text-ai'
                  : 'text-ink',
            )}
          >
            {`${String(value)}年`}
          </button>
        </li>
      ))}
    </ul>
  );
}
