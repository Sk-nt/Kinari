import { describe, expect, it } from 'vitest';
import {
  eventDays,
  eventOccurrences,
  moveEventDates,
  occurrencesBetween,
  validateEventRange,
} from './events';
import type { CalendarEvent } from './types';

const T = '2026-12-01T00:00:00.000Z';

function event(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id: 'e1',
    title: '会議',
    allDay: false,
    startDate: '2026-12-14',
    startTime: '10:00',
    endDate: '2026-12-14',
    endTime: '11:00',
    color: 'blue',
    location: '',
    memo: '',
    recurrence: null,
    recurrenceUntil: null,
    createdAt: T,
    updatedAt: T,
    ...overrides,
  };
}

describe('eventOccurrences', () => {
  it('繰り返さない予定は、範囲に重なれば 1 回', () => {
    expect(eventOccurrences(event(), '2026-12-13', '2026-12-19')).toHaveLength(1);
    expect(eventOccurrences(event(), '2026-12-15', '2026-12-19')).toHaveLength(0);
  });

  it('何日かにまたがる予定は、終わりが範囲に入れば出す', () => {
    const trip = event({ startDate: '2026-12-12', endDate: '2026-12-14', allDay: true });
    expect(eventDays(trip)).toBe(2);
    expect(eventOccurrences(trip, '2026-12-13', '2026-12-19')).toEqual([
      { event: trip, startDate: '2026-12-12', endDate: '2026-12-14' },
    ]);
  });

  it('毎週の予定は、範囲の中の回をすべて出し、終わりの日で止まる', () => {
    const weekly = event({
      recurrence: { frequency: 'weekly', interval: 1, weekdays: [1, 3] },
      recurrenceUntil: '2026-12-23',
    });
    expect(eventOccurrences(weekly, '2026-12-01', '2026-12-31').map((o) => o.startDate)).toEqual([
      '2026-12-14',
      '2026-12-16',
      '2026-12-21',
      '2026-12-23',
    ]);
  });

  it('始まる前の範囲には出さない', () => {
    const daily = event({ recurrence: { frequency: 'daily', interval: 1 } });
    expect(eventOccurrences(daily, '2026-12-01', '2026-12-13')).toHaveLength(0);
    expect(eventOccurrences(daily, '2027-01-01', '2027-01-03')).toHaveLength(3);
  });
});

describe('occurrencesBetween', () => {
  it('日付の順、同じ日は終日を先に、そのあと時刻の順', () => {
    const late = event({ id: 'late', startTime: '15:00', endTime: '16:00' });
    const allDay = event({ id: 'all', allDay: true });
    const early = event({ id: 'early', startTime: '08:00', endTime: '09:00' });
    expect(
      occurrencesBetween([late, allDay, early], '2026-12-14', '2026-12-14').map((o) => o.event.id),
    ).toEqual(['all', 'early', 'late']);
  });
});

describe('validateEventRange', () => {
  it('終わりが始まりより前ならエラー', () => {
    expect(() => {
      validateEventRange(event({ endDate: '2026-12-13' }));
    }).toThrow('終了日');
    expect(() => {
      validateEventRange(event({ endTime: '09:00' }));
    }).toThrow('終了時刻');
    expect(() => {
      validateEventRange(event({ allDay: true, endTime: '09:00' }));
    }).not.toThrow();
  });
});

describe('moveEventDates', () => {
  it('日数を保って動かす', () => {
    expect(
      moveEventDates({ startDate: '2026-12-12', endDate: '2026-12-14' }, '2026-12-30'),
    ).toEqual({ startDate: '2026-12-30', endDate: '2027-01-01' });
  });
});
