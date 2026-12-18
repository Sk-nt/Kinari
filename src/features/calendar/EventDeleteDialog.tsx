import * as Dialog from '@radix-ui/react-dialog';
import { format } from 'date-fns';
import { useState } from 'react';
import { useStore } from 'zustand';
import { Button } from '../../components/ui/Button';
import { eventTitle } from '../../domain/events';
import { parseDateOnly } from '../../lib/date';
import { useRepositories } from '../../state/repositoriesContext';
import { eventDeleteStore, removeEvents } from './eventDelete';

/**
 * 一緒に作った予定（「ほかの日にも作成」）を消すときに出す小窓（2026-12-18 の依頼）。
 * 「この予定だけ削除」と「N 件すべて削除」を選べる。どちらも通知の「元に戻す」で戻せる
 */
export function EventDeleteDialog() {
  const pending = useStore(eventDeleteStore, (state) => state.pending);
  const repositories = useRepositories();
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const close = () => {
    eventDeleteStore.setState({ pending: null });
    setError(null);
    setRunning(false);
  };

  async function run(all: boolean) {
    if (pending === null) return;
    setRunning(true);
    setError(null);
    try {
      await removeEvents(repositories.events, all ? pending.group : [pending.event]);
      pending.onRemoved?.();
      close();
    } catch {
      setError('削除できませんでした。もう一度お試しください');
      setRunning(false);
    }
  }

  const dates =
    pending === null
      ? ''
      : pending.group
          .map((event) => event.startDate)
          .sort()
          .map((date) => format(parseDateOnly(date), 'M/d'))
          .join('、');

  return (
    <Dialog.Root
      open={pending !== null}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[55] bg-scrim" />
        <Dialog.Content
          role="alertdialog"
          className="fixed top-[15vh] left-1/2 z-[60] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl bg-paper p-5 shadow-2xl ring-1 ring-line focus:outline-none sm:p-6"
        >
          <Dialog.Title className="mb-3 text-base font-medium text-ink">
            {pending === null ? '' : `予定「${eventTitle(pending.event)}」を削除`}
          </Dialog.Title>
          {pending !== null && (
            <div className="space-y-4">
              <Dialog.Description className="text-sm text-ink-muted">
                {`この予定は、ほかの日と一緒に作った ${String(pending.group.length)} 件のうちの 1 つです（${dates}）。`}
              </Dialog.Description>
              {error !== null && (
                <p role="alert" className="text-sm text-red-800">
                  {error}
                </p>
              )}
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Dialog.Close asChild>
                  <Button variant="ghost">キャンセル</Button>
                </Dialog.Close>
                <Button
                  variant="secondary"
                  disabled={running}
                  onClick={() => {
                    void run(false);
                  }}
                >
                  この予定だけ削除
                </Button>
                <Button
                  variant="danger"
                  disabled={running}
                  onClick={() => {
                    void run(true);
                  }}
                >
                  {`${String(pending.group.length)} 件すべて削除`}
                </Button>
              </div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
