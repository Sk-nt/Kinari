import * as Dialog from '@radix-ui/react-dialog';
import { useStore } from 'zustand';
import { Button } from '../../components/ui/Button';
import { signInToSync, skipSyncWelcome, syncStore } from '../../sync/session';
import { LogoMark } from '../sidebar/LogoMark';
import { InitialChoicePanel } from './InitialChoicePanel';

/**
 * 最初に開いたときの「ログインする／ログインせずに使う」の画面。
 * この端末でログインしたことがあれば出さない。「ログインせずに使う」を選んだら、次からも出さない
 */
export function SyncWelcome() {
  const { welcome, status, problem, asking } = useStore(syncStore);
  const connecting = status === 'connecting';

  return (
    <Dialog.Root open={welcome}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          // どちらかを選ぶまで閉じない（Esc・外側のクリックでは閉じない）
          onEscapeKeyDown={(event) => {
            event.preventDefault();
          }}
          onInteractOutside={(event) => {
            event.preventDefault();
          }}
          className="fixed top-[12vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 space-y-4 rounded-xl bg-paper p-5 shadow-2xl ring-1 ring-line focus:outline-none sm:p-6"
        >
          <div className="flex items-center gap-3">
            <LogoMark />
            <Dialog.Title className="text-lg font-semibold text-ink">
              Ledger へようこそ
            </Dialog.Title>
          </div>
          <Dialog.Description className="text-sm text-ink-muted">
            Google
            アカウントでログインすると、ほかの端末と同じタスク・ノート・予定を使えます。ログインせずに使うと、この端末だけに保存します（あとから設定の「同期」でログインできます）。
          </Dialog.Description>

          {asking ? (
            <InitialChoicePanel />
          ) : (
            <div className="flex flex-col gap-2">
              <Button
                variant="primary"
                disabled={status === 'loading' || connecting}
                onClick={() => {
                  void signInToSync();
                }}
              >
                {connecting ? 'クラウドとつないでいます…' : 'Google でログイン'}
              </Button>
              <Button variant="ghost" onClick={skipSyncWelcome}>
                ログインせずに使う
              </Button>
            </div>
          )}
          {problem !== null && (
            <p role="alert" className="text-sm text-red-800">
              {problem}
            </p>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
