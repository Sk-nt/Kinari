/**
 * 変えた時刻（updatedAt）の新しい順に、count 件だけ取り出す。
 * 全体を並べ替えずに 1 回なぞるだけで済ませる。同じ時刻なら、元の並びで先にあるものを先にする
 */
export function newestByUpdatedAt<T extends { updatedAt: string }>(
  list: readonly T[],
  count: number,
): T[] {
  const top: T[] = [];
  for (const item of list) {
    const last = top.at(-1);
    // もう count 件あり、いちばん古いものより新しくなければ入れない
    if (
      top.length >= count &&
      last !== undefined &&
      item.updatedAt.localeCompare(last.updatedAt) <= 0
    ) {
      continue;
    }
    // 自分より古いものの手前に入れる（同じ時刻のものの後ろ）
    const index = top.findIndex((other) => item.updatedAt.localeCompare(other.updatedAt) > 0);
    top.splice(index === -1 ? top.length : index, 0, item);
    if (top.length > count) top.pop();
  }
  return top;
}
