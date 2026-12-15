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

async function changedIds(table: DBCoreTable, req: DBCoreMutateRequest): Promise<string[]> {
  if (req.type === 'deleteRange') {
    // 範囲で消す（clear など）ときは、消す前にどの記録かを調べておく
    const found = await table.query({
      trans: req.trans,
      values: false,
      query: { index: table.schema.primaryKey, range: req.range },
    });
    return found.result.map(String);
  }
  if (req.type === 'delete') return req.keys.map(String);
  return req.keys ? req.keys.map(String) : idsOf(req.values);
}

function wrapTable(table: DBCoreTable, name: SyncTable, onChange: (change: LocalChange) => void) {
  return {
    ...table,
    async mutate(req: DBCoreMutateRequest) {
      const trans = req.trans as unknown as IDBTransaction;
      if (remoteTransactions.has(trans)) return table.mutate(req);

      const ids = await changedIds(table, req);

      const response = await table.mutate(req);
      if (ids.length > 0) {
        // 途中で失敗して取り消されたときは送らないよう、確定してから知らせる
        trans.addEventListener('complete', () => {
          onChange({ table: name, ids });
        });
      }
      return response;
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
