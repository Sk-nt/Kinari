import { PlusIcon as Plus, XIcon as X } from '../../components/icons';
import { useState, type SubmitEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { japaneseHolidays } from '../../domain/holidays';
import { shortDateLabel, WEEKDAY_LABELS } from '../../domain/recurrence';
import type { CalendarSettings as Settings } from '../../domain/types';
import type { CalendarSettingsPatch } from '../../data/repositories';
import { useCalendarSettings } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { useToday } from '../../state/clock';
import { reportActionError } from '../tasks/taskActions';

const fieldClass = 'min-h-9 rounded border border-line bg-paper-raised px-2 text-sm text-ink';

/**
 * 営業日・休みの設定（予定の「営業日」「休みなら前の営業日」などで使う）。
 * 休みの曜日・日本の祝日・会社の休み・営業日にする日
 */
export function CalendarSettings() {
  const live = useCalendarSettings();
  const repositories = useRepositories();
  if (live.status === 'loading') return <LoadingState />;
  if (live.status === 'error') return <ErrorState title="設定を読み込めませんでした" />;
  const settings = live.data;

  const save = (patch: CalendarSettingsPatch) => {
    repositories.calendarSettings.update(patch).catch((error: unknown) => {
      reportActionError(error, '保存できませんでした。もう一度お試しください');
    });
  };

  return (
    <div className="space-y-6 text-sm text-ink">
      <p className="text-ink-muted">
        予定の繰り返しで「営業日」や「休みなら前の営業日」を選んだときに使います。カレンダーには祝日・休みの名前を出します。
      </p>

      <fieldset>
        <legend className="mb-2 font-medium">休みの曜日</legend>
        <div className="flex flex-wrap gap-3">
          {WEEKDAY_LABELS.map((label, weekday) => (
            <label key={label} className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={settings.offWeekdays.includes(weekday)}
                onChange={(event) => {
                  save({
                    offWeekdays: event.target.checked
                      ? [...settings.offWeekdays, weekday]
                      : settings.offWeekdays.filter((day) => day !== weekday),
                  });
                }}
                className="size-4 accent-ai"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={settings.useNationalHolidays}
          onChange={(event) => {
            save({ useNationalHolidays: event.target.checked });
          }}
          className="size-4 accent-ai"
        />
        日本の祝日を休みにする（振替休日・国民の休日を含む）
      </label>

      <HolidayList settings={settings} onSave={save} />
      <WorkdayList settings={settings} onSave={save} />
      <NationalHolidayPreview />
    </div>
  );
}

function HolidayList({
  settings,
  onSave,
}: {
  settings: Settings;
  onSave: (patch: CalendarSettingsPatch) => void;
}) {
  const [date, setDate] = useState('');
  const [name, setName] = useState('');

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (date === '') return;
    onSave({
      holidays: [
        ...settings.holidays.filter((holiday) => holiday.date !== date),
        { date, name: name.trim() },
      ],
    });
    setDate('');
    setName('');
  }

  return (
    <section aria-labelledby="calendar-holidays" className="space-y-2">
      <h3 id="calendar-holidays" className="font-medium">
        会社などの休み
      </h3>
      {settings.holidays.length > 0 && (
        <ul className="space-y-1">
          {settings.holidays.map((holiday) => (
            <li key={holiday.date} className="flex items-center gap-2">
              <span className="w-28 shrink-0 tabular-nums">{shortDateLabel(holiday.date)}</span>
              <span className="min-w-0 flex-1 truncate">
                {holiday.name === '' ? '休み' : holiday.name}
              </span>
              <button
                type="button"
                aria-label={`${shortDateLabel(holiday.date)}の休みを消す`}
                onClick={() => {
                  onSave({ holidays: settings.holidays.filter((h) => h.date !== holiday.date) });
                }}
                className="inline-flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-paper-sunken hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
        <input
          type="date"
          aria-label="休みの日"
          value={date}
          onChange={(event) => {
            setDate(event.target.value);
          }}
          className={fieldClass}
        />
        <input
          aria-label="休みの名前"
          placeholder="名前（例：年末年始）"
          value={name}
          autoComplete="off"
          onChange={(event) => {
            setName(event.target.value);
          }}
          className={`${fieldClass} w-48`}
        />
        <Button type="submit" disabled={date === ''}>
          <Plus aria-hidden="true" className="size-4" />
          休みを追加
        </Button>
      </form>
    </section>
  );
}

function WorkdayList({
  settings,
  onSave,
}: {
  settings: Settings;
  onSave: (patch: CalendarSettingsPatch) => void;
}) {
  const [date, setDate] = useState('');

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (date === '') return;
    onSave({ workdays: [...settings.workdays, date] });
    setDate('');
  }

  return (
    <section aria-labelledby="calendar-workdays" className="space-y-2">
      <h3 id="calendar-workdays" className="font-medium">
        営業日にする日
      </h3>
      <p className="text-ink-muted">休みの曜日や祝日でも、営業日として数える日（休日出勤など）。</p>
      {settings.workdays.length > 0 && (
        <ul className="space-y-1">
          {settings.workdays.map((workday) => (
            <li key={workday} className="flex items-center gap-2">
              <span className="w-28 shrink-0 tabular-nums">{shortDateLabel(workday)}</span>
              <span className="flex-1" />
              <button
                type="button"
                aria-label={`${shortDateLabel(workday)}を営業日にするのをやめる`}
                onClick={() => {
                  onSave({ workdays: settings.workdays.filter((d) => d !== workday) });
                }}
                className="inline-flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-paper-sunken hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
        <input
          type="date"
          aria-label="営業日にする日"
          value={date}
          onChange={(event) => {
            setDate(event.target.value);
          }}
          className={fieldClass}
        />
        <Button type="submit" disabled={date === ''}>
          <Plus aria-hidden="true" className="size-4" />
          営業日を追加
        </Button>
      </form>
    </section>
  );
}

/** 今年の日本の祝日（計算が合っているか見て確かめられるように） */
function NationalHolidayPreview() {
  const year = Number(useToday().slice(0, 4));
  const holidays = [...japaneseHolidays(year).entries()];
  return (
    <details className="text-ink-muted">
      <summary className="cursor-pointer hover:text-ink">{`${String(year)} 年の祝日を見る`}</summary>
      <ul className="mt-2 grid gap-x-6 gap-y-0.5 sm:grid-cols-2">
        {holidays.map(([date, name]) => (
          <li key={date} className="flex gap-3">
            <span className="w-28 shrink-0 tabular-nums">{shortDateLabel(date)}</span>
            <span>{name}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
