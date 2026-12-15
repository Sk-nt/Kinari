import { useStore } from 'zustand';
import { Button } from '../../components/ui/Button';
import {
  answerInitialChoice,
  signInToSync,
  signOutOfSync,
  syncStore,
  type SyncStatus,
} from '../../sync/session';

const STATUS_LABELS: Record<SyncStatus, string> = {
  unavailable: '',
  loading: '準備しています…',
  signedOut: 'ログインしていません（この端末だけに保存しています）',
  connecting: 'クラウドとつないでいます…',
  synced: '同期済み',
  sending: '変更を送っています…',
  offline: 'オフライン（つながったら自動で送ります）',
  error: '同期できていません',
};

/** ほかの端末と同じデータを使う（Firebase。Google アカウントでログイン） */
export function SyncSettings() {
  const { status, user, problem, asking } = useStore(syncStore);

  if (status === 'unavailable') {
    return (
      <p className="text-sm text-ink-muted">
        このビルドでは同期を使えません（Firebase の接続先が設定されていません）。
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-muted">
        Google
        アカウントでログインすると、タスク・プロジェクト・ステータス・タグ・ノートを、ほかの端末と同じものにそろえます。
        表示の好み（ダークモードなど）は端末ごとです。ログインしていない間は、この端末だけに保存します。
      </p>

      <p role="status" className="text-sm text-ink">
        {user ? `${user.email ?? 'ログイン中'}：` : ''}
        {STATUS_LABELS[status]}
      </p>
      {problem !== null && <p className="text-sm text-red-800">{problem}</p>}

      {asking && (
        <div
          role="group"
          aria-label="どちらのデータを残すか"
          className="space-y-3 rounded-lg border border-line bg-paper-raised p-4"
        >
          <p className="text-sm text-ink">
            この端末とクラウドの両方にデータがあります。どちらを残しますか？残さなかった方は消えます（心配なら、先に下の「バックアップ」で書き出してください）。
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={() => {
                answerInitialChoice('useCloud');
              }}
            >
              クラウドのデータを使う
            </Button>
            <Button
              onClick={() => {
                answerInitialChoice('useDevice');
              }}
            >
              この端末のデータでクラウドを置き換える
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                answerInitialChoice('cancel');
              }}
            >
              やめる（ログアウト）
            </Button>
          </div>
        </div>
      )}

      {user ? (
        <Button
          onClick={() => {
            void signOutOfSync();
          }}
        >
          ログアウト
        </Button>
      ) : (
        <Button
          variant="primary"
          disabled={status === 'loading'}
          onClick={() => {
            void signInToSync();
          }}
        >
          Google でログイン
        </Button>
      )}
    </div>
  );
}
