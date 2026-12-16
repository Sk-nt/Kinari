import { describe, expect, it } from 'vitest';
import { BATCH_BYTES, BATCH_SIZE, splitBatches } from './batches';

describe('splitBatches', () => {
  it('件数の上限で区切る', () => {
    const items = Array.from({ length: BATCH_SIZE * 2 + 1 }, (_, i) => i);
    expect(splitBatches(items, () => 1).map((batch) => batch.length)).toEqual([
      BATCH_SIZE,
      BATCH_SIZE,
      1,
    ]);
  });

  it('大きな記録（写真など）は、大きさの上限で区切る', () => {
    const big = BATCH_BYTES / 4;
    const items = [1, 2, 3, 4, 5];
    expect(splitBatches(items, () => big).map((batch) => batch.length)).toEqual([4, 1]);
  });

  it('上限より大きな 1 件も、1 件だけで送る', () => {
    expect(splitBatches(['a', 'b'], () => BATCH_BYTES * 2)).toEqual([['a'], ['b']]);
  });
});
