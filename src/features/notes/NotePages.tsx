import * as ContextMenu from '@radix-ui/react-context-menu';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ArrowSquareOutIcon as Open,
  PencilSimpleIcon as Pencil,
  PlusIcon as Plus,
  TrashIcon as Trash2,
} from '../../components/icons';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { noteTitle, pagesOf } from '../../domain/notes';
import type { Note } from '../../domain/types';
import { cx } from '../../lib/cx';
import { useRepositories } from '../../state/repositoriesContext';
import { excerpt } from './format';
import { createNoteAndOpen } from './noteActions';
import { FolderNameDialog } from './FolderNameDialog';
import { MENU_CONTENT_CLASS, MENU_ITEM_CLASS } from './folderActions';
import { useMediaQuery } from '../../state/media';
import { showToast } from '../../state/toastStore';

function pageTitle(note: Note, isRoot: boolean): string {
  if (note.title.trim() !== '') return note.title;
  return isRoot ? '無題のノート' : '無題のページ';
}

/**
 * ノートの設定パネルの「ページ」。親のノートと、その中のページを並べ、
 * 押すとそのページを開く（タイトルと本文の始めを小さく見せる）。ページの中ではページを作らず、親に足す。
 * 右クリックで、開く・名前を変更・削除（2026-12-18 の依頼）
 */
export function NotePages({
  root,
  current,
  notes,
}: {
  root: Note;
  current: Note;
  notes: readonly Note[];
}) {
  const repositories = useRepositories();
  const navigate = useNavigate();
  const pages = pagesOf(root.id, notes);
  const items = [root, ...pages];
  const coarse = useMediaQuery('(pointer: coarse)');
  const [renaming, setRenaming] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState<Note | null>(null);
  const deletingRoot = deleting !== null && deleting.id === root.id;

  return (
    // 右パネルの中で残りの高さを使い、一覧だけをスクロールする
    <section aria-labelledby="note-pages-heading" className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex shrink-0 items-center justify-between">
        <h2 id="note-pages-heading" className="text-sm font-medium text-ink">
          ページ
        </h2>
        <button
          type="button"
          onClick={() => {
            createNoteAndOpen(repositories, navigate, { parentId: root.id });
          }}
          className="inline-flex min-h-8 items-center gap-1 rounded-md px-2 text-xs text-ink-muted hover:bg-paper-sunken hover:text-ink"
        >
          <Plus aria-hidden="true" className="size-4" />
          ページを追加
        </button>
      </div>
      {pages.length === 0 ? (
        <p className="text-xs text-ink-muted">ページはまだありません。</p>
      ) : (
        <ul
          aria-label="ページの一覧"
          className="-mx-1 min-h-0 flex-1 space-y-1 overflow-y-auto px-1 py-0.5"
        >
          {items.map((item) => {
            const isRoot = item.id === root.id;
            const isCurrent = item.id === current.id;
            const preview = excerpt(item.body, 60);
            return (
              <li key={item.id}>
                <ContextMenu.Root>
                  <ContextMenu.Trigger asChild disabled={coarse}>
                    <Link
                      to={`/notes/${item.id}`}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={cx(
                        'block rounded-md px-2.5 py-1.5 text-sm',
                        isCurrent
                          ? 'bg-paper-sunken font-medium text-ink ring-1 ring-line'
                          : 'text-ink hover:bg-paper-sunken',
                        !isRoot && 'ml-3',
                      )}
                    >
                      <span className="block truncate">{pageTitle(item, isRoot)}</span>
                      {preview !== '' && (
                        <span className="mt-0.5 line-clamp-2 block text-xs font-normal text-ink-muted">
                          {preview}
                        </span>
                      )}
                    </Link>
                  </ContextMenu.Trigger>
                  <ContextMenu.Portal>
                    <ContextMenu.Content
                      aria-label={`${isRoot ? 'ノート' : 'ページ'}「${pageTitle(item, isRoot)}」の操作`}
                      collisionPadding={8}
                      className={MENU_CONTENT_CLASS}
                    >
                      <ContextMenu.Item
                        disabled={isCurrent}
                        onSelect={() => {
                          void navigate(`/notes/${item.id}`);
                        }}
                        className={MENU_ITEM_CLASS}
                      >
                        <Open aria-hidden="true" className="size-4" />
                        開く
                      </ContextMenu.Item>
                      <ContextMenu.Item
                        onSelect={() => {
                          setRenaming(item);
                        }}
                        className={MENU_ITEM_CLASS}
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                        名前を変更
                      </ContextMenu.Item>
                      <ContextMenu.Separator className="my-1 h-px bg-line" />
                      <ContextMenu.Item
                        onSelect={() => {
                          setDeleting(item);
                        }}
                        className={cx(MENU_ITEM_CLASS, 'text-red-700')}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                        {isRoot ? 'ノートを削除' : 'ページを削除'}
                      </ContextMenu.Item>
                    </ContextMenu.Content>
                  </ContextMenu.Portal>
                </ContextMenu.Root>
              </li>
            );
          })}
        </ul>
      )}
      <FolderNameDialog
        open={renaming !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setRenaming(null);
        }}
        title={renaming?.id === root.id ? 'ノートの名前を変更' : 'ページの名前を変更'}
        fieldLabel={renaming?.id === root.id ? 'ノート名' : 'ページ名'}
        initialName={renaming?.title ?? ''}
        submitLabel="変更する"
        onSubmit={async (name) => {
          if (renaming === null) return;
          await repositories.notes.update(renaming.id, { title: name });
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setDeleting(null);
        }}
        title={
          deleting === null
            ? ''
            : `${deletingRoot ? 'ノート' : 'ページ'}「${noteTitle(deleting)}」を削除`
        }
        description={
          deletingRoot
            ? 'ノートと、その中のページ・写真・PDF をゴミ箱に移します。30 日間は設定の「ゴミ箱」から元に戻せます。紐づけたタスクは残ります。'
            : 'ページと、その中の写真・PDF をゴミ箱に移します。30 日間は設定の「ゴミ箱」から元に戻せます。紐づけたタスクは残ります。'
        }
        confirmLabel="削除する"
        danger
        onConfirm={async () => {
          if (deleting === null) return;
          const target = deleting;
          await repositories.notes.remove(target.id);
          showToast({
            message: `${deletingRoot ? 'ノート' : 'ページ'}「${noteTitle(target)}」をゴミ箱に移しました`,
          });
          // 開いているページ（かノートごと）を消したら、親のノート・フォルダへ戻る
          if (deletingRoot) {
            void navigate(root.folderId === null ? '/notes' : `/notes/folders/${root.folderId}`);
          } else if (target.id === current.id) {
            void navigate(`/notes/${root.id}`);
          }
        }}
      />
    </section>
  );
}
