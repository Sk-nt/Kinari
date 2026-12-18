import { createDexieRepositories, openKinariDB } from '../data/dexie';
import type { Repositories } from '../data/repositories';
import { trashPurgeCutoff } from '../domain/trash';
import { createSyncMiddleware } from '../sync/middleware';
import { noteLocalChange, startSync } from '../sync/session';

export interface AppServices {
  repositories: Repositories;
}

async function bootstrap(): Promise<AppServices> {
  const db = openKinariDB();
  // 同期するテーブルの変更を見張る（開く前に入れる）。つないでいない端末では何も送らない
  db.use(createSyncMiddleware(noteLocalChange));
  await db.open();
  const repositories = createDexieRepositories(db);

  // 30 日を過ぎたゴミ箱のタスクを完全に削除する。失敗してもアプリは使えるので、記録だけ残す
  try {
    await repositories.tasks.purgeDeleted(trashPurgeCutoff(new Date()));
    // ゴミ箱のノートも、30 日たったものを完全に削除する（2026-12-18）
    await repositories.notes.purgeDeleted(trashPurgeCutoff(new Date()));
  } catch (error: unknown) {
    console.error('ゴミ箱の整理に失敗しました', error);
  }

  // ほかの端末との同期（Firebase）。設定のないビルドでは何もしない。失敗してもアプリは使える
  void startSync(db).catch((error: unknown) => {
    console.error('同期を始められませんでした', error);
  });

  return { repositories };
}

let servicesPromise: Promise<AppServices> | null = null;

/** アプリ全体で 1 度だけ起動処理を行い、その結果を共有する */
export function getAppServices(): Promise<AppServices> {
  servicesPromise ??= bootstrap();
  return servicesPromise;
}
