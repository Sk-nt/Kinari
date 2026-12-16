import * as Dialog from '@radix-ui/react-dialog';
import { useState, type SubmitEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { isDomainError } from '../../domain/errors';

/** フォルダの名前を入れるダイアログ（追加・名前の変更で使う） */
export function FolderNameDialog({
  open,
  onOpenChange,
  title,
  initialName,
  submitLabel,
  fieldLabel = 'フォルダ名',
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  initialName: string;
  submitLabel: string;
  /** 入力欄の名前（ノートの名前を変えるときは「ノート名」） */
  fieldLabel?: string;
  /** 失敗したら例外を投げる（ダイアログにエラーを出す） */
  onSubmit: (name: string) => Promise<void>;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-[15vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-xl bg-paper p-5 shadow-2xl ring-1 ring-line focus:outline-none sm:p-6"
        >
          <Dialog.Title className="mb-3 text-base font-medium text-ink">{title}</Dialog.Title>
          {open && (
            <NameForm
              initialName={initialName}
              submitLabel={submitLabel}
              fieldLabel={fieldLabel}
              onSubmit={onSubmit}
              onDone={() => {
                onOpenChange(false);
              }}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function NameForm({
  initialName,
  submitLabel,
  fieldLabel,
  onSubmit,
  onDone,
}: {
  initialName: string;
  submitLabel: string;
  fieldLabel: string;
  onSubmit: (name: string) => Promise<void>;
  onDone: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setRunning(true);
    setError(null);
    try {
      await onSubmit(name);
      onDone();
    } catch (caught: unknown) {
      setError(
        isDomainError(caught) ? caught.message : '保存できませんでした。もう一度お試しください',
      );
      setRunning(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
      className="space-y-4"
    >
      <label className="block space-y-1.5">
        <span className="text-sm text-ink">{fieldLabel}</span>
        <input
          value={name}
          autoFocus
          autoComplete="off"
          onChange={(event) => {
            setName(event.target.value);
          }}
          className="min-h-9 w-full rounded-md border border-line bg-paper-raised px-3 text-sm text-ink"
        />
      </label>
      {error !== null && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Dialog.Close asChild>
          <Button variant="ghost">キャンセル</Button>
        </Dialog.Close>
        <Button type="submit" variant="primary" disabled={running}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
