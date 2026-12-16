import type { DBCore, DBCoreMutateRequest, DBCoreTable, Middleware } from 'dexie';
import { isSyncTable, type SyncTable } from './tables';

/** 書き込みが確定した（トランザクションが完了した）変更 */
export interface LocalChange {
  table: SyncTable;
  ids: string[];
}

/** クラウドから受け取った変更を書き込むトランザクション。これは「この端末の変更」として送り返さない */
const remoteTransactions = new WeakSet<object>();

export function markRemoteTransaction(idbTransaction: object): void {
  remoteTransactions.add(idbTransaction);
}

function idsOf(values: readonly unknown[]): string[] {
  return values
    .map((value) =>
      typeof value === 'object' && value !== null && 'id' in value ? String(value.id) : null,
    )
    .filter((id): id is string => id !== null);
}

function wrapTable(table: DBCoreTable, name: SyncTable, onChange: (change: LocalChange) => void) {
  return {
    ...table,
    // async/await は使わない。Dexie は自分の Promise の then でトランザクションの文脈（PSD）を引き継ぐので、
    // ネイティブの await をはさむと、下の層（hooks）がトランザクションを見失う
    mutate(req: DBCoreMutateRequest) {
      const trans = req.trans as unknown as IDBTransaction;
      if (remoteTransactions.has(trans)) return table.mutate(req);

      const notify = (ids: string[]) => {
        if (ids.length === 0) return;
        // 途中で失敗して取り消されたときは送らないよう、確定してから知らせる
        trans.addEventListener('complete', () => {
          onChange({ table: name, ids });
        });
      };

      if (req.type === 'deleteRange') {
        // 範囲で消す（clear など）ときは、消す前にどの記録かを調べておく
        return table
          .query({
            trans: req.trans,
            values: false,
            query: { index: table.schema.primaryKey, range: req.range },
          })
          .then((found) => {
            notify(found.result.map(String));
            return table.mutate(req);
          });
      }
      if (req.type === 'delete') notify(req.keys.map(String));
      else notify(req.keys ? req.keys.map(String) : idsOf(req.values));
      return table.mutate(req);
    },
  };
}

/**
 * IndexedDB への書き込みを見張り、同期するテーブルの変更を onChange に知らせる（Dexie の DBCore ミドルウェア）。
 * どの画面・どの Repository から書いても漏れないよう、Repository ではなくここで拾う
 */
export function createSyncMiddleware(onChange: (change: LocalChange) => void): Middleware<DBCore> {
  return {
    stack: 'dbcore',
    name: 'ledgerSync',
    create(down) {
      return {
        ...down,
        table(name) {
          const table = down.table(name);
          return isSyncTable(name) ? wrapTable(table, name, onChange) : table;
        },
      };
    },
  };
}
