import type { CalendarSettings } from '../../domain/types';
import { CALENDAR_SETTINGS_ID, DEFAULT_CALENDAR_SETTINGS } from '../../domain/workdays';
import { DomainError } from '../../domain/errors';
import type { CalendarSettingsRepository } from '../repositories';
import type { KinariDB } from './db';
import { subscribeQuery, timestamp, type RepositoryDeps } from './shared';

/** 営業日・休みの設定。1 件だけを id「calendar」で持つ（ほかの端末とも同期する） */
export function createCalendarSettingsRepository(
  db: KinariDB,
  deps: RepositoryDeps,
): CalendarSettingsRepository {
  async function get(): Promise<CalendarSettings> {
    return (await db.calendarSettings.get(CALENDAR_SETTINGS_ID)) ?? DEFAULT_CALENDAR_SETTINGS;
  }

  return {
    get,

    update(patch) {
      return db.transaction('rw', db.calendarSettings, async () => {
        const current = await get();
        const next: CalendarSettings = {
          ...current,
          ...patch,
          id: CALENDAR_SETTINGS_ID,
          updatedAt: timestamp(deps),
        };
        if (next.offWeekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) {
          throw new DomainError('validation', '曜日が正しくありません');
        }
        next.offWeekdays = [...new Set(next.offWeekdays)].sort((a, b) => a - b);
        next.holidays = [...next.holidays].sort((a, b) => a.date.localeCompare(b.date));
        next.workdays = [...new Set(next.workdays)].sort((a, b) => a.localeCompare(b));
        await db.calendarSettings.put(next);
        return next;
      });
    },

    subscribe(listener, onError) {
      return subscribeQuery(get, listener, onError);
    },
  };
}
