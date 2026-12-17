import { describe, expect, it } from 'vitest';
import {
  MAIN_LIST,
  eventColor,
  eventListId,
  knownListId,
  nextListColor,
  shownEvents,
  shownTasks,
} from './calendarLists';
import { autoColorOf } from './taskColor';
import type { CalendarList } from './types';

const work: CalendarList = { ...MAIN_LIST, id: 'work', name: '仕事', color: 'green', order: 1 };
const lists = [MAIN_LIST, work];

describe('カレンダーのリスト', () => {
  it('リストを決めていない予定はメイン', () => {
    expect(eventListId({})).toBe('main');
    expect(eventListId({ listId: null })).toBe('main');
    expect(eventListId({ listId: 'work' })).toBe('work');
  });

  it('予定の色は、予定ごとの色があればそれ、なければ予定ごとに決まった自動の色', () => {
    expect(eventColor({ id: 'a', color: 'red' })).toBe('red');
    expect(eventColor({ id: 'a', color: null })).toBe(autoColorOf('a'));
    // 自動の色は ID ごとにばらばら（同じ ID なら同じ色）
    const colors = new Set(
      ['e1', 'e2', 'e3', 'e4', 'e5', 'e6'].map((id) => eventColor({ id, color: null })),
    );
    expect(colors.size).toBeGreaterThan(1);
  });

  it('消えたリストはメインとして扱う', () => {
    expect(knownListId('gone', lists)).toBe('main');
    expect(knownListId('work', lists)).toBe('work');
  });

  it('隠したリストの予定・タスクを除く', () => {
    const events = [{ listId: null }, { listId: 'work' }, { listId: 'gone' }];
    expect(shownEvents(events, lists, ['work'])).toEqual([{ listId: null }, { listId: 'gone' }]);
    expect(shownEvents(events, lists, ['main'])).toEqual([{ listId: 'work' }]);
    const tasks = [{ calendarListId: 'work' }, {}];
    expect(shownTasks(tasks, lists, ['work'])).toEqual([{}]);
  });

  it('新しいリストには、まだ使っていない色を選ぶ', () => {
    expect(nextListColor(lists)).not.toBe('green');
    expect(nextListColor(lists)).not.toBe(MAIN_LIST.color);
  });
});
