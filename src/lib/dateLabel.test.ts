import { describe, expect, it } from 'vitest';
import { dateLabel, dateTimeLabel, eventRangeLabel } from './dateLabel';

const NOW = new Date(2026, 11, 18, 9, 0);

describe('dateLabel', () => {
  it('今年なら年を省き、曜日をつける', () => {
    expect(dateLabel('2026-12-18', NOW)).toBe('12月18日（金）');
    expect(dateLabel('2027-01-04', NOW)).toBe('2027年1月4日（月）');
    expect(dateTimeLabel('2026-12-18', '10:00', NOW)).toBe('12月18日（金） 10:00');
    expect(dateTimeLabel('2026-12-18', null, NOW)).toBe('12月18日（金）');
  });

  it('予定の日時を、終日・同じ日・日をまたぐで書き分ける', () => {
    const base = {
      allDay: false,
      startDate: '2026-12-18',
      startTime: '10:00',
      endDate: '2026-12-18',
      endTime: '11:30',
    };
    expect(eventRangeLabel(base, NOW)).toBe('12月18日（金） 10:00〜11:30');
    expect(eventRangeLabel({ ...base, allDay: true }, NOW)).toBe('12月18日（金） 終日');
    expect(eventRangeLabel({ ...base, endDate: '2026-12-19', endTime: '09:00' }, NOW)).toBe(
      '12月18日（金） 10:00 〜 12月19日（土） 09:00',
    );
    expect(eventRangeLabel({ ...base, allDay: true, endDate: '2026-12-20' }, NOW)).toBe(
      '12月18日（金） 〜 12月20日（日） 終日',
    );
  });
});
