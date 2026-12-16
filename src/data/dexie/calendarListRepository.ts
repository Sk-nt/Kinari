import { MAIN_LIST, MAIN_LIST_ID } from '../../domain/calendarLists';
import { DomainError } from '../../domain/errors';
import type { CalendarList, ID } from '../../domain/types';
import { nameKey, requireName } from '../../domain/validation';
import { mergeDefined } from '../../lib/object';
import type { CalendarListRepository } from '../repositories';
import type { KinariDB } from './db';
import { subscribeQuery, timestamp, type RepositoryDeps } from './shared';

function assertUniqueName(lists: readonly CalendarList[], name: string, exceptId?: ID): void {
  const key = nameKey(name);
  if (lists.some((list) => list.id !== exceptId && nameKey(list.name) === key)) {
    throw new DomainError('duplicate-name', `「${name}」というリストはすでにあります`);
  }
}

/**
 * カレンダーのリスト。「メイン」は保存していなくても必ずある（名前・色を変えたときに保存する）。
 * 消せるのはメイン以外で、そのリストの予定・タスクはメインへ移す
 */
export function createCalendarListRepository(
  db: KinariDB,
  deps: RepositoryDeps,
): CalendarListRepository {
  async function list(): Promise<CalendarList[]> {
    const stored = await db.calendarLists.toArray();
    const lists = stored.some((item) => item.id === MAIN_LIST_ID) ? stored : [MAIN_LIST, ...stored];
    return lists.sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
  }

  return {
    list,

    create(input) {
      return db.transaction('rw', db.calendarLists, async () => {
        const lists = await list();
        const name = requireName(input.name);
        assertUniqueName(lists, name);
        const now = timestamp(deps);
        const created: CalendarList = {
          id: deps.createId(),
          name,
          color: input.color,
          order: Math.max(0, ...lists.map((item) => item.order)) + 1,
          createdAt: now,
          updatedAt: now,
        };
        await db.calendarLists.add(created);
        return created;
      });
    },

    update(id, patch) {
      return db.transaction('rw', db.calendarLists, async () => {
        const lists = await list();
        const current = lists.find((item) => item.id === id);
        if (!current) throw new DomainError('not-found', 'リストが見つかりません');
        const next = mergeDefined<CalendarList>(current, patch);
        if (patch.name !== undefined) {
          next.name = requireName(patch.name);
          assertUniqueName(lists, next.name, id);
        }
        next.updatedAt = timestamp(deps);
        await db.calendarLists.put(next);
        return next;
      });
    },

    remove(id) {
      if (id === MAIN_LIST_ID) {
        return Promise.reject(new DomainError('validation', 'メインのリストは削除できません'));
      }
      return db.transaction('rw', db.calendarLists, db.events, db.tasks, async () => {
        const now = timestamp(deps);
        // 消すリストの予定・タスクはメインへ移す（同期で他の端末にも伝わるよう、更新日時も変える）
        await db.events
          .filter((event) => event.listId === id)
          .modify((event) => {
            event.listId = null;
            event.updatedAt = now;
          });
        await db.tasks
          .filter((task) => task.calendarListId === id)
          .modify((task) => {
            task.calendarListId = null;
            task.updatedAt = now;
          });
        await db.calendarLists.delete(id);
      });
    },

    subscribe(listener, onError) {
      return subscribeQuery(list, listener, onError);
    },
  };
}
