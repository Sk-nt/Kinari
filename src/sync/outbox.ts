import type { SyncTable } from './tables';

/**
 * まだクラウドへ送っていない変更（テーブルと ID）。localStorage に残すので、送る前に閉じても次に開いたときに送る。
 * 同じ記録を何度変えても 1 件にまとめ、送るときにその時点の中身を読む。
 * 番号（seq）は、送っている間にまた変わったときに、送り終えた印で消してしまわないためのもの
 */
export interface Outbox {
  add: (table: SyncTable, id: string) => void;
  /** 送る前の変更の一覧 */
  pending: () => { table: SyncTable; id: string; seq: number }[];
  has: (table: SyncTable, id: string) => boolean;
  /** 送り終えたら消す（そのあとにまた変わっていたら残す） */
  done: (table: SyncTable, id: string, seq: number) => void;
  clear: () => void;
}

type Entries = Record<string, number>;

const keyOf = (table: SyncTable, id: string) => `${table}/${id}`;

export function createOutbox(storage: Storage, storageKey: string): Outbox {
  function read(): Entries {
    try {
      const raw = storage.getItem(storageKey);
      const parsed: unknown = raw === null ? {} : JSON.parse(raw);
      return typeof parsed === 'object' && parsed !== null ? (parsed as Entries) : {};
    } catch {
      return {};
    }
  }
  function write(entries: Entries) {
    storage.setItem(storageKey, JSON.stringify(entries));
  }
  let counter = Date.now();

  return {
    add(table, id) {
      const entries = read();
      counter += 1;
      entries[keyOf(table, id)] = counter;
      write(entries);
    },
    pending() {
      return Object.entries(read()).map(([key, seq]) => {
        const slash = key.indexOf('/');
        return { table: key.slice(0, slash) as SyncTable, id: key.slice(slash + 1), seq };
      });
    },
    has(table, id) {
      return keyOf(table, id) in read();
    },
    done(table, id, seq) {
      const key = keyOf(table, id);
      const entries = read();
      if (entries[key] === seq) {
        write(Object.fromEntries(Object.entries(entries).filter(([k]) => k !== key)));
      }
    },
    clear() {
      storage.removeItem(storageKey);
    },
  };
}
