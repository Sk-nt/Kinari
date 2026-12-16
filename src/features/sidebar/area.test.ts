import { describe, expect, it } from 'vitest';
import { areaOf } from './area';

describe('areaOf', () => {
  it('ノート・カレンダーの画面を見分け、設定はどれでもなく、ほかはタスクにする', () => {
    expect(areaOf('/notes')).toBe('notes');
    expect(areaOf('/notes/folders/abc')).toBe('notes');
    expect(areaOf('/calendar')).toBe('calendar');
    expect(areaOf('/')).toBe('tasks');
    expect(areaOf('/projects/p1')).toBe('tasks');
    expect(areaOf('/settings')).toBeNull();
    expect(areaOf('/notebook')).toBe('tasks');
  });
});
