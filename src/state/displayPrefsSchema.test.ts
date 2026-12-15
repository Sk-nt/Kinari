import { describe, expect, it } from 'vitest';
import { parseDisplayPrefs } from './displayPrefsSchema';

describe('parseDisplayPrefs', () => {
  it('正しい値はそのまま', () => {
    expect(parseDisplayPrefs({ layout: 'calendar' })).toEqual({
      layout: 'calendar',
      query: { filters: [], sorts: [], groupBy: null },
    });
  });

  it('なくしたリスト（表）は既定のボードとして読む', () => {
    expect(parseDisplayPrefs({ layout: 'table' }).layout).toBeNull();
    expect(parseDisplayPrefs({ layout: 'list' }).layout).toBeNull();
  });

  it('壊れた値は既定値に戻す', () => {
    expect(parseDisplayPrefs('broken')).toEqual({
      layout: null,
      query: { filters: [], sorts: [], groupBy: null },
    });
    expect(parseDisplayPrefs({ layout: 'grid' })).toEqual({
      layout: null,
      query: { filters: [], sorts: [], groupBy: null },
    });
  });
});
