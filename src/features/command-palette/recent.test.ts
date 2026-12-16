import { describe, expect, it } from 'vitest';
import { newestByUpdatedAt } from './recent';

const item = (id: string, updatedAt: string) => ({ id, updatedAt });

describe('newestByUpdatedAt', () => {
  it('新しい順に count 件だけ返す', () => {
    const list = [
      item('a', '2026-01-02'),
      item('b', '2026-01-05'),
      item('c', '2026-01-01'),
      item('d', '2026-01-04'),
      item('e', '2026-01-03'),
    ];
    expect(newestByUpdatedAt(list, 3).map((x) => x.id)).toEqual(['b', 'd', 'e']);
  });

  it('並べ替えて先頭を取ったときと同じ結果になる（同じ時刻は元の並び順）', () => {
    const list = [
      item('a', '2026-01-02'),
      item('b', '2026-01-03'),
      item('c', '2026-01-02'),
      item('d', '2026-01-03'),
      item('e', '2026-01-01'),
    ];
    const expected = [...list].sort((x, y) => y.updatedAt.localeCompare(x.updatedAt)).slice(0, 3);
    expect(newestByUpdatedAt(list, 3)).toEqual(expected);
  });

  it('件数が足りないときは全部、0 件なら空', () => {
    expect(newestByUpdatedAt([item('a', '1')], 5)).toHaveLength(1);
    expect(newestByUpdatedAt([item('a', '1')], 0)).toEqual([]);
  });
});
