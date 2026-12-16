/** Firestore の 1 回のまとめ書きの上限（500 件）より少し少なくする */
export const BATCH_SIZE = 400;
/**
 * 1 回のまとめ書きの大きさの目安（Firestore の上限は 10 MiB）。
 * ノートの写真・PDF は 1 件 1MB 近くあるので、件数だけでなく大きさでも区切る
 */
export const BATCH_BYTES = 8 * 1024 * 1024;

/** 送る中身を、件数と大きさの上限に収まるまとまりに分ける */
export function splitBatches<T>(items: readonly T[], sizeOf: (item: T) => number): T[][] {
  const batches: T[][] = [];
  let current: T[] = [];
  let bytes = 0;
  for (const item of items) {
    const size = sizeOf(item);
    if (current.length > 0 && (current.length >= BATCH_SIZE || bytes + size > BATCH_BYTES)) {
      batches.push(current);
      current = [];
      bytes = 0;
    }
    current.push(item);
    bytes += size;
  }
  if (current.length > 0) batches.push(current);
  return batches;
}
