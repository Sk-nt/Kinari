import { addDays } from 'date-fns';
import { parseDateOnly, toDateOnly } from '../lib/date';
import { japaneseHolidayName } from './holidays';
import type { CalendarSettings, DateOnly } from './types';

export const CALENDAR_SETTINGS_ID = 'calendar';

/** はじめの設定：土日と日本の祝日が休み */
export const DEFAULT_CALENDAR_SETTINGS: CalendarSettings = {
  id: CALENDAR_SETTINGS_ID,
  offWeekdays: [0, 6],
  useNationalHolidays: true,
  holidays: [],
  workdays: [],
  updatedAt: '1970-01-01T00:00:00.000Z',
};

/** その日の休みの名前（会社の休み → 祝日の順。休みの名前がなければ null） */
export function holidayName(date: DateOnly, settings: CalendarSettings): string | null {
  const custom = settings.holidays.find((holiday) => holiday.date === date);
  if (custom) return custom.name === '' ? '休み' : custom.name;
  return settings.useNationalHolidays ? japaneseHolidayName(date) : null;
}

/** 営業日か（休みの曜日・祝日・会社の休みでない日。「営業日にする日」は必ず営業日） */
export function isWorkday(date: DateOnly, settings: CalendarSettings): boolean {
  if (settings.workdays.includes(date)) return true;
  if (settings.offWeekdays.includes(parseDateOnly(date).getDay())) return false;
  return holidayName(date, settings) === null;
}

/** 前（-1）か次（1）の、いちばん近い営業日（その日が営業日ならその日）。見つからなければ null */
export function nearestWorkday(
  date: DateOnly,
  direction: 1 | -1,
  settings: CalendarSettings,
): DateOnly | null {
  let current = parseDateOnly(date);
  // 毎日が休みの設定でも止まるように、1 年分までにする
  for (let i = 0; i < 366; i += 1) {
    const value = toDateOnly(current);
    if (isWorkday(value, settings)) return value;
    current = addDays(current, direction);
  }
  return null;
}

/** 設定ごとの、月 → 営業日の覚え書き（設定が変わると別の覚え書きになる） */
const monthCache = new WeakMap<CalendarSettings, Map<string, DateOnly[]>>();

/** その月の営業日（日付の早い順） */
export function workdaysOfMonth(
  year: number,
  month: number,
  settings: CalendarSettings,
): DateOnly[] {
  let byMonth = monthCache.get(settings);
  if (!byMonth) {
    byMonth = new Map();
    monthCache.set(settings, byMonth);
  }
  const cacheKey = `${String(year)}-${String(month)}`;
  const cached = byMonth.get(cacheKey);
  if (cached) return cached;
  const result: DateOnly[] = [];
  const last = new Date(year, month, 0).getDate();
  for (let day = 1; day <= last; day += 1) {
    const value = toDateOnly(new Date(year, month - 1, day));
    if (isWorkday(value, settings)) result.push(value);
  }
  byMonth.set(cacheKey, result);
  return result;
}
