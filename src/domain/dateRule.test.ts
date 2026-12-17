import { describe, expect, it } from 'vitest';
import {
  checkFormula,
  dateRuleDates,
  describeDateRule,
  upcomingDates,
  validateDateRule,
} from './dateRule';
import { FORMULA_GUIDE } from './formulaGuide';
import type { CalendarSettings, DateRule } from './types';
import { DEFAULT_CALENDAR_SETTINGS, isWorkday } from './workdays';

const settings: CalendarSettings = DEFAULT_CALENDAR_SETTINGS;

function dates(rule: DateRule, from: string, to: string, custom = settings) {
  return dateRuleDates(rule, from, to, custom, '2000-01-01', null);
}

describe('営業日', () => {
  it('土日と祝日は休み。会社の休み・営業日にする日も効く', () => {
    expect(isWorkday('2026-12-16', settings)).toBe(true);
    expect(isWorkday('2026-12-19', settings)).toBe(false); // 土曜
    expect(isWorkday('2027-01-01', settings)).toBe(false); // 元日
    const custom = {
      ...settings,
      holidays: [{ date: '2026-12-29', name: '年末休み' }],
      workdays: ['2026-12-19'],
    };
    expect(isWorkday('2026-12-29', custom)).toBe(false);
    expect(isWorkday('2026-12-19', custom)).toBe(true);
  });
});

describe('日付のルール', () => {
  it('5 のつく日', () => {
    const rule: DateRule = { kind: 'monthDays', days: [5, 15, 25], shift: 'none' };
    expect(dates(rule, '2027-01-01', '2027-01-31')).toEqual([
      '2027-01-05',
      '2027-01-15',
      '2027-01-25',
    ]);
    expect(describeDateRule(rule)).toBe('毎月 5・15・25 日');
  });

  it('休みなら前の営業日にずらす（25 日払い）', () => {
    // 2027-04-25 は日曜 → 23 日（金）
    const rule: DateRule = { kind: 'monthDays', days: [25], shift: 'before' };
    expect(dates(rule, '2027-04-01', '2027-04-30')).toEqual(['2027-04-23']);
  });

  it('月末と、休みならなし', () => {
    const rule: DateRule = { kind: 'monthDays', days: [32], shift: 'skip' };
    // 2027-02-28 は日曜なのでなし、2027-03-31 は水曜
    expect(dates(rule, '2027-02-01', '2027-03-31')).toEqual(['2027-03-31']);
    expect(describeDateRule(rule)).toBe('毎月 月末（休みならなし）');
  });

  it('第 n 営業日と最終営業日', () => {
    // 2027 年 1 月：1 日は元日、4 日（月）が第 1 営業日、29 日（金）が最終営業日
    expect(dates({ kind: 'nthWorkday', n: 1 }, '2027-01-01', '2027-01-31')).toEqual(['2027-01-04']);
    expect(dates({ kind: 'nthWorkday', n: -1 }, '2027-01-01', '2027-01-31')).toEqual([
      '2027-01-29',
    ]);
  });

  it('式：日本語の名前を続けて書いても読める', () => {
    const rule: DateRule = { kind: 'formula', expression: '営業日かつ曜日==金曜', shift: 'none' };
    expect(dates(rule, '2026-12-01', '2026-12-31')).toEqual([
      '2026-12-04',
      '2026-12-11',
      '2026-12-18',
      '2026-12-25',
    ]);
  });

  it('式：in と %', () => {
    const rule: DateRule = {
      kind: 'formula',
      expression: 'day % 10 == 5 and month in [1, 2]',
      shift: 'none',
    };
    expect(dates(rule, '2027-01-01', '2027-03-31')).toEqual([
      '2027-01-05',
      '2027-01-15',
      '2027-01-25',
      '2027-02-05',
      '2027-02-15',
      '2027-02-25',
    ]);
  });

  it('式の誤りは、どこがおかしいか伝える', () => {
    expect(() => {
      checkFormula('日 ==');
    }).toThrow('式が途中で終わっています');
    expect(() => {
      checkFormula('りんご == 1');
    }).toThrow('使えません');
    expect(() => {
      validateDateRule({ kind: 'monthDays', days: [], shift: 'none' });
    }).toThrow('日を 1 つ以上選んでください');
  });

  it('次の回の見本', () => {
    expect(
      upcomingDates({ kind: 'monthDays', days: [10], shift: 'none' }, '2026-12-16', settings, 2),
    ).toEqual(['2027-01-10', '2027-02-10']);
  });
});

describe('設定の「日付の式」に載せる例', () => {
  it('どの例も、式として読める', () => {
    for (const group of FORMULA_GUIDE) {
      for (const item of group.items) {
        expect(() => {
          checkFormula(item.example);
        }, item.example).not.toThrow();
      }
    }
  });

  it('休日・でない・比べる例が、説明どおりの日になる', () => {
    const formula = (expression: string): DateRule => ({
      kind: 'formula',
      expression,
      shift: 'none',
    });
    expect(dates(formula('休日 かつ 日 <= 7'), '2026-12-01', '2026-12-31')).toEqual([
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(dates(formula('日 <= 7 かつ 曜日 == 月曜'), '2026-12-01', '2026-12-31')).toEqual([
      '2026-12-07',
    ]);
    expect(dates(formula('でない 祝日 かつ 曜日 == 月曜'), '2026-12-01', '2026-12-31')).toEqual([
      '2026-12-07',
      '2026-12-14',
      '2026-12-21',
      '2026-12-28',
    ]);
    expect(dates(formula('日 == 日数 - 1'), '2027-02-01', '2027-02-28')).toEqual(['2027-02-27']);
  });
});
