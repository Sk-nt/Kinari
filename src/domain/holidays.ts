import type { DateOnly } from './types';

/**
 * 日本の国民の祝日（「国民の祝日に関する法律」）。2000〜2099 年を、いまの決まりで計算する。
 * 2019〜2021 年の特別な日（即位の日・オリンピックでの移動）も入れてある。
 * 春分・秋分の日は、国立天文台の簡易式（1980〜2099 年に使える）で求める
 */

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function key(year: number, month: number, day: number): DateOnly {
  return `${String(year)}-${pad(month)}-${pad(day)}`;
}

/** その月の第 n 月曜日の日付（日） */
function nthMonday(year: number, month: number, n: number): number {
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const firstMonday = 1 + ((8 - firstWeekday) % 7);
  return firstMonday + (n - 1) * 7;
}

function springEquinox(year: number): number {
  return Math.floor(20.8431 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
}

function autumnEquinox(year: number): number {
  return Math.floor(23.2488 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
}

/** 振替休日・国民の休日を除いた、その年の祝日 */
function baseHolidays(year: number): Map<DateOnly, string> {
  const days = new Map<DateOnly, string>();
  const add = (month: number, day: number, name: string) => {
    days.set(key(year, month, day), name);
  };
  add(1, 1, '元日');
  add(1, nthMonday(year, 1, 2), '成人の日');
  add(2, 11, '建国記念の日');
  if (year >= 2020) add(2, 23, '天皇誕生日');
  add(3, springEquinox(year), '春分の日');
  add(4, 29, '昭和の日');
  add(5, 3, '憲法記念日');
  add(5, 4, 'みどりの日');
  add(5, 5, 'こどもの日');
  // 海の日・スポーツの日・山の日は、東京オリンピックの年（2020・2021）だけ日付が違う
  if (year === 2020) {
    add(7, 23, '海の日');
    add(7, 24, 'スポーツの日');
    add(8, 10, '山の日');
  } else if (year === 2021) {
    add(7, 22, '海の日');
    add(7, 23, 'スポーツの日');
    add(8, 8, '山の日');
  } else {
    add(7, nthMonday(year, 7, 3), '海の日');
    if (year >= 2016) add(8, 11, '山の日');
    add(10, nthMonday(year, 10, 2), year >= 2020 ? 'スポーツの日' : '体育の日');
  }
  add(9, nthMonday(year, 9, 3), '敬老の日');
  add(9, autumnEquinox(year), '秋分の日');
  add(11, 3, '文化の日');
  add(11, 23, '勤労感謝の日');
  if (year <= 2018) add(12, 23, '天皇誕生日');
  if (year === 2019) {
    add(5, 1, '天皇の即位の日');
    add(10, 22, '即位礼正殿の儀の行われる日');
  }
  return days;
}

const cache = new Map<number, ReadonlyMap<DateOnly, string>>();

/** その年の祝日（振替休日・国民の休日を含む）。日付 → 名前 */
export function japaneseHolidays(year: number): ReadonlyMap<DateOnly, string> {
  const cached = cache.get(year);
  if (cached) return cached;
  const days = baseHolidays(year);
  const isHoliday = (date: Date) =>
    days.has(key(date.getFullYear(), date.getMonth() + 1, date.getDate()));

  // 国民の休日：前の日と次の日が祝日で、その日が祝日でも日曜でもない日
  for (const date of [...days.keys()]) {
    const [y, m, d] = date.split('-').map(Number) as [number, number, number];
    const between = new Date(y, m - 1, d + 1);
    const after = new Date(y, m - 1, d + 2);
    if (
      between.getFullYear() === year &&
      !isHoliday(between) &&
      between.getDay() !== 0 &&
      isHoliday(after)
    ) {
      days.set(key(year, between.getMonth() + 1, between.getDate()), '国民の休日');
    }
  }

  // 振替休日：日曜の祝日の後の、最初の祝日でない日
  for (const date of [...days.keys()]) {
    const [y, m, d] = date.split('-').map(Number) as [number, number, number];
    if (new Date(y, m - 1, d).getDay() !== 0) continue;
    const next = new Date(y, m - 1, d + 1);
    while (isHoliday(next)) next.setDate(next.getDate() + 1);
    if (next.getFullYear() === year) {
      days.set(key(year, next.getMonth() + 1, next.getDate()), '振替休日');
    }
  }

  const sorted = new Map([...days.entries()].sort(([a], [b]) => a.localeCompare(b)));
  cache.set(year, sorted);
  return sorted;
}

/** その日の祝日の名前（祝日でなければ null） */
export function japaneseHolidayName(date: DateOnly): string | null {
  const year = Number(date.slice(0, 4));
  if (year < 2000 || year > 2099) return null;
  return japaneseHolidays(year).get(date) ?? null;
}
