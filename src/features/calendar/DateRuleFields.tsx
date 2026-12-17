import { useId } from 'react';
import {
  HOLIDAY_SHIFT_LABELS,
  MONTH_END,
  checkFormula,
  upcomingDates,
  validateDateRule,
} from '../../domain/dateRule';
import { isDomainError } from '../../domain/errors';
import { shortDateLabel } from '../../domain/recurrence';
import { HOLIDAY_SHIFTS, type DateOnly } from '../../domain/types';
import { DEFAULT_CALENDAR_SETTINGS } from '../../domain/workdays';
import { cx } from '../../lib/cx';
import { useCalendarSettings } from '../../state/liveData';
import { ruleOf, type RuleDraft, type RuleKind } from './ruleDraft';

const DAY_PRESETS: { label: string; days: number[] }[] = [
  { label: '5 のつく日', days: [5, 15, 25] },
  { label: '0 のつく日', days: [10, 20, 30] },
  { label: '5・10 日（ごとおび）', days: [5, 10, 15, 20, 25, MONTH_END] },
];

const FORMULA_EXAMPLES = [
  { expression: '=MOD(DAY(D),10)=5', note: '5 のつく日' },
  { expression: '=AND(WORKDAY(D-1,1)=D,WEEKDAY(D)=6)', note: '営業日の金曜' },
  { expression: '=D=WORKDAY(EOMONTH(D,-1),3)', note: '毎月 第 3 営業日' },
  { expression: '=D=WORKDAY(EOMONTH(D,0)+1,-1)', note: '毎月 最終営業日' },
  { expression: '=AND(ROUNDUP(DAY(D)/7,0)=2,WEEKDAY(D)=3)', note: '第 2 火曜' },
  { expression: '=OR(MOD(DAY(D),10)=5,D=EOMONTH(D,0))', note: '5 のつく日と月末' },
];

const chipClass =
  'inline-flex min-h-8 items-center rounded-md px-2.5 text-xs ring-1 ring-line hover:bg-paper-sunken aria-pressed:bg-ai-soft aria-pressed:text-ink aria-pressed:ring-ai';

/** 選んだルールの細かい設定と、次の回の見本 */
export function DateRuleFields({
  kind,
  draft,
  onChange,
  startDate,
}: {
  kind: RuleKind;
  draft: RuleDraft;
  onChange: (patch: Partial<RuleDraft>) => void;
  startDate: DateOnly;
}) {
  const ids = useId();
  const live = useCalendarSettings();
  const settings = live.status === 'ready' ? live.data : DEFAULT_CALENDAR_SETTINGS;

  let preview: DateOnly[] = [];
  let problem: string | null = null;
  try {
    if (kind === 'formula' && draft.expression.trim() !== '') checkFormula(draft.expression);
    const rule = validateDateRule(ruleOf(kind, draft));
    if (startDate !== '') preview = upcomingDates(rule, startDate, settings, 4);
  } catch (caught: unknown) {
    problem = isDomainError(caught) ? caught.message : null;
  }
  const showProblem = problem !== null && !(kind === 'formula' && draft.expression.trim() === '');

  const toggleDay = (day: number) => {
    onChange({
      days: draft.days.includes(day) ? draft.days.filter((d) => d !== day) : [...draft.days, day],
    });
  };

  return (
    <div className="space-y-3 rounded-lg bg-paper-sunken/60 p-3">
      {kind === 'monthDays' && (
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="よく使う日">
            {DAY_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  onChange({ days: preset.days });
                }}
                className={chipClass}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div role="group" aria-label="日" className="grid grid-cols-7 gap-1">
            {Array.from({ length: 31 }, (_, index) => index + 1).map((day) => (
              <button
                key={day}
                type="button"
                aria-pressed={draft.days.includes(day)}
                onClick={() => {
                  toggleDay(day);
                }}
                className={cx(chipClass, 'justify-center px-0')}
              >
                {day}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={draft.days.includes(MONTH_END)}
              onClick={() => {
                toggleDay(MONTH_END);
              }}
              className={cx(chipClass, 'col-span-2 justify-center')}
            >
              月末
            </button>
          </div>
        </>
      )}

      {kind === 'nthWorkday' && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-ink">
          <select
            aria-label="数える向き"
            value={draft.fromEnd ? 'end' : 'start'}
            onChange={(event) => {
              onChange({ fromEnd: event.target.value === 'end' });
            }}
            className="min-h-9 rounded-md border border-line bg-paper-raised px-3 text-sm text-ink"
          >
            <option value="start">月の初めから</option>
            <option value="end">月末から</option>
          </select>
          <input
            type="number"
            aria-label="何番目の営業日"
            min={1}
            max={23}
            value={draft.n}
            onChange={(event) => {
              onChange({ n: Number(event.target.value) });
            }}
            className="min-h-9 w-20 rounded-md border border-line bg-paper-raised px-3 text-sm text-ink"
          />
          <span>番目の営業日</span>
        </div>
      )}

      {kind === 'formula' && (
        <div className="space-y-2">
          <label htmlFor={`${ids}-formula`} className="text-xs font-medium text-ink-muted">
            式
          </label>
          <input
            id={`${ids}-formula`}
            value={draft.expression}
            placeholder="例：=MOD(DAY(D),10)=5"
            autoComplete="off"
            spellCheck={false}
            aria-describedby={`${ids}-formula-help`}
            onChange={(event) => {
              onChange({ expression: event.target.value });
            }}
            className="min-h-9 w-full rounded-md border border-line bg-paper-raised px-3 font-mono text-sm text-ink"
          />
          <details id={`${ids}-formula-help`} className="text-xs text-ink-muted">
            <summary className="cursor-pointer hover:text-ink">式の書き方</summary>
            <div className="mt-2 space-y-2 leading-relaxed">
              <p>
                スプレッドシートと同じ形の式です。D が調べている日で、TRUE
                になった日に予定を入れます。営業日は WORKDAY・NETWORKDAYS
                で、休みは設定の「営業日・休み」に従います。
              </p>
              <p>
                使える関数：DATE・DAY・MONTH・YEAR・WEEKDAY・EOMONTH・EDATE・DAYS・WORKDAY・NETWORKDAYS・ISHOLIDAY・AND・OR・NOT・IF・MOD・INT・ROUND・ROUNDUP・ROUNDDOWN・ABS・MIN・MAX。一覧と使用例は、設定の「日付の式」にあります。
              </p>
              <ul className="space-y-1">
                {FORMULA_EXAMPLES.map((example) => (
                  <li key={example.expression}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange({ expression: example.expression });
                      }}
                      className="rounded px-1 font-mono text-ink underline-offset-2 hover:underline"
                    >
                      {example.expression}
                    </button>
                    <span>：{example.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </details>
        </div>
      )}

      {(kind === 'monthDays' || kind === 'formula') && (
        <label className="flex flex-wrap items-center gap-2 text-sm text-ink">
          <span className="text-xs font-medium text-ink-muted">休みに当たったら</span>
          <select
            value={draft.shift}
            onChange={(event) => {
              const shift = HOLIDAY_SHIFTS.find((value) => value === event.target.value);
              if (shift) onChange({ shift });
            }}
            className="min-h-9 rounded-md border border-line bg-paper-raised px-3 text-sm text-ink"
          >
            {HOLIDAY_SHIFTS.map((shift) => (
              <option key={shift} value={shift}>
                {HOLIDAY_SHIFT_LABELS[shift]}
              </option>
            ))}
          </select>
        </label>
      )}

      <p aria-live="polite" className="text-xs text-ink-muted">
        {showProblem ? (
          <span className="text-red-800">{problem}</span>
        ) : preview.length > 0 ? (
          `次の回：${preview.map((date) => shortDateLabel(date)).join('、')}`
        ) : problem === null ? (
          '1 年のうちに当てはまる日がありません'
        ) : (
          ''
        )}
      </p>
    </div>
  );
}
