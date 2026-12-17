import { describe, expect, it } from 'vitest';
import { migrateEventFormula } from './formulaMigration';

describe('予定の式の移行', () => {
  it('前の形の式を新しい形にし、ほかのルールと読めない式はそのままにする', () => {
    const old = { dateRule: { kind: 'formula', expression: '日 % 10 == 5', shift: 'before' } };
    migrateEventFormula(old);
    expect(old.dateRule).toEqual({
      kind: 'formula',
      expression: '=MOD(DAY(D),10)=5',
      shift: 'before',
    });

    const other = { dateRule: { kind: 'monthDays', days: [5], shift: 'none' } };
    migrateEventFormula(other);
    expect(other.dateRule).toEqual({ kind: 'monthDays', days: [5], shift: 'none' });

    const broken = { dateRule: { kind: 'formula', expression: '((', shift: 'none' } };
    migrateEventFormula(broken);
    expect(broken.dateRule.expression).toBe('((');

    const none = { dateRule: null };
    migrateEventFormula(none);
    expect(none.dateRule).toBeNull();
  });
});
