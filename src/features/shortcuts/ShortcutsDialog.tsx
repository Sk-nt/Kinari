import * as Dialog from '@radix-ui/react-dialog';
import { Fragment } from 'react';
import {
  MouseLeftIcon as MouseLeft,
  MouseRightIcon as MouseRight,
  XIcon as X,
} from '../../components/icons';
import {
  MOUSE_DOUBLE_CLICK,
  MOUSE_DRAG,
  MOUSE_LABELS,
  MOUSE_RIGHT_CLICK,
  SHORTCUT_GROUPS,
  type ShortcutEntry,
} from '../../domain/shortcuts';
import { shortcutsStore, useShortcutsOpen } from '../../state/shortcutsStore';

/** キー 1 つ。マウスの操作はアイコンで出し、名前（右クリックなど）は読み上げにだけ足す */
function KeyLabel({ name }: { name: string }) {
  const mouse = MOUSE_LABELS[name];
  if (mouse === undefined) return <>{name}</>;
  const Icon = name === MOUSE_RIGHT_CLICK ? MouseRight : MouseLeft;
  return (
    <span className="inline-flex items-center gap-0.5 align-middle">
      <Icon aria-hidden="true" className="size-4" />
      {/* ドラッグ・ダブルクリックは、アイコンだけではクリックと見分けられないので文字も出す */}
      {name === MOUSE_DRAG || name === MOUSE_DOUBLE_CLICK ? (
        mouse
      ) : (
        <span className="sr-only">{mouse}</span>
      )}
    </span>
  );
}

/** 押すキーの表示（同時に押すキーは「+」、どれか 1 つでよいときは「 / 」でつなぐ） */
function KeysLabel({ keys }: { keys: ShortcutEntry['keys'] }) {
  return keys.map((combo, i) => (
    <Fragment key={combo.join('+')}>
      {i > 0 && ' / '}
      {combo.map((name, j) => (
        <Fragment key={name}>
          {j > 0 && '+'}
          <KeyLabel name={name} />
        </Fragment>
      ))}
    </Fragment>
  ));
}

/** キーボードショートカットの一覧（画面の上に出す小窓。Esc・× で閉じる） */
export function ShortcutsDialog() {
  const open = useShortcutsOpen();
  return (
    <Dialog.Root open={open} onOpenChange={shortcutsStore.getState().setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-paper-raised shadow-2xl ring-1 ring-line focus:outline-none"
        >
          <div className="flex items-center justify-between px-6 pt-5 pb-3">
            <Dialog.Title className="text-base font-semibold text-ink">
              キーボードショートカット
            </Dialog.Title>
            <Dialog.Close
              aria-label="閉じる"
              className="inline-flex size-8 items-center justify-center rounded-full text-ink-muted ring-1 ring-line hover:bg-paper-sunken hover:text-ink"
            >
              <X aria-hidden="true" className="size-4" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pb-6">
            {SHORTCUT_GROUPS.map((group) => (
              <section key={group.title} aria-labelledby={`shortcuts-${group.title}`}>
                <h3
                  id={`shortcuts-${group.title}`}
                  className="mb-1 text-xs font-medium text-ink-muted"
                >
                  {group.title}
                </h3>
                <dl>
                  {group.entries.map((entry) => (
                    <div
                      key={entry.description}
                      className="flex items-center justify-between gap-4 py-1.5 text-sm"
                    >
                      <dt className="text-ink">{entry.description}</dt>
                      <dd className="shrink-0 text-ink-muted tabular-nums">
                        <KeysLabel keys={entry.keys} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
