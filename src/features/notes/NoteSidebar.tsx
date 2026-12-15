import * as ContextMenu from '@radix-ui/react-context-menu';
import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
  CaretDownIcon as ChevronDown,
  CaretRightIcon as ChevronRight,
  FolderSimpleIcon as Folder,
  NotebookIcon as Notebook,
  PencilSimpleIcon as Pencil,
  PlusIcon as Plus,
  TrashIcon as Trash2,
} from '../../components/icons';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { childFolders, folderDescendantIds } from '../../domain/notes';
import type { Note, NoteFolder } from '../../domain/types';
import { cx } from '../../lib/cx';
import { useNoteFolders, useNotes } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast } from '../../state/toastStore';
import { SidebarLink, type SidebarProps } from '../sidebar/SidebarLink';
import { FolderNameDialog } from './FolderNameDialog';
import { createNoteAndOpen } from './noteActions';

const MENU_ITEM_CLASS =
  'flex min-h-8 cursor-pointer items-center gap-2 rounded px-2 text-sm text-ink outline-none select-none data-[highlighted]:bg-paper-sunken';

/** フォルダの追加・名前の変更・削除の、いま開いているダイアログ */
type FolderAction =
  | { kind: 'create'; parent: NoteFolder | null }
  | { kind: 'rename'; folder: NoteFolder }
  | { kind: 'delete'; folder: NoteFolder };

/** サイドバーの「Notes」：すべてのノートと、フォルダの木 */
export function NoteLinks({
  onNavigate,
  headingClassName,
}: SidebarProps & { headingClassName: string }) {
  const notes = useNotes();
  const folders = useNoteFolders();
  const repositories = useRepositories();
  const navigate = useNavigate();
  const location = useLocation();
  const [action, setAction] = useState<FolderAction | null>(null);
  // 閉じたフォルダ（初めは全部開いている）
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  // メニューから別の画面へ移るときは、閉じたメニューがフォルダへフォーカスを戻さないようにする
  // （戻すと、開いたノートのタイトル欄からフォーカスが奪われ、打った文字が入らない）
  const leavingRef = useRef(false);

  const noteList = notes.status === 'ready' ? notes.data : [];
  const folderList = folders.status === 'ready' ? folders.data : [];

  function newNote(folderId: string | null) {
    onNavigate?.();
    createNoteAndOpen(repositories, navigate, { folderId });
  }

  function toggle(id: string) {
    const next = new Set(collapsed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCollapsed(next);
  }

  function renderFolders(parentId: string | null, depth: number) {
    const children = childFolders(parentId, folderList);
    if (children.length === 0) return null;
    return (
      <ul className={cx('space-y-0.5', depth > 0 && 'ml-3 border-l border-line pl-1.5')}>
        {children.map((folder) => {
          const hasChildren = folderList.some((f) => f.parentId === folder.id);
          const open = !collapsed.has(folder.id);
          return (
            <li key={folder.id}>
              <ContextMenu.Root>
                {/* 右クリック（キーボードでは Shift＋F10）で、フォルダの操作を出す */}
                <ContextMenu.Trigger asChild>
                  <div className="flex items-center">
                    {hasChildren ? (
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-label={`フォルダ「${folder.name}」の中を${open ? '閉じる' : '開く'}`}
                        onClick={() => {
                          toggle(folder.id);
                        }}
                        className="inline-flex size-6 shrink-0 items-center justify-center rounded text-ink-muted hover:bg-paper hover:text-ink"
                      >
                        {open ? (
                          <ChevronDown aria-hidden="true" className="size-4" />
                        ) : (
                          <ChevronRight aria-hidden="true" className="size-4" />
                        )}
                      </button>
                    ) : (
                      <span aria-hidden="true" className="w-6 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <SidebarLink
                        to={`/notes/folders/${folder.id}`}
                        icon={<Folder />}
                        onNavigate={onNavigate}
                        count={countNotes(noteList, folder.id)}
                        countLabel="ノート"
                      >
                        {folder.name}
                      </SidebarLink>
                    </div>
                  </div>
                </ContextMenu.Trigger>
                <ContextMenu.Portal>
                  <ContextMenu.Content
                    aria-label={`フォルダ「${folder.name}」の操作`}
                    onCloseAutoFocus={(event) => {
                      if (!leavingRef.current) return;
                      leavingRef.current = false;
                      event.preventDefault();
                    }}
                    collisionPadding={8}
                    className="z-40 min-w-44 rounded-lg bg-paper-raised p-1 shadow-xl ring-1 ring-line"
                  >
                    <ContextMenu.Item
                      onSelect={() => {
                        leavingRef.current = true;
                        newNote(folder.id);
                      }}
                      className={MENU_ITEM_CLASS}
                    >
                      <Plus aria-hidden="true" className="size-4" />
                      ノートを追加
                    </ContextMenu.Item>
                    <ContextMenu.Item
                      onSelect={() => {
                        setAction({ kind: 'create', parent: folder });
                      }}
                      className={MENU_ITEM_CLASS}
                    >
                      <Folder aria-hidden="true" className="size-4" />
                      フォルダを追加
                    </ContextMenu.Item>
                    <ContextMenu.Item
                      onSelect={() => {
                        setAction({ kind: 'rename', folder });
                      }}
                      className={MENU_ITEM_CLASS}
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                      名前を変更
                    </ContextMenu.Item>
                    <ContextMenu.Item
                      onSelect={() => {
                        setAction({ kind: 'delete', folder });
                      }}
                      className={cx(MENU_ITEM_CLASS, 'text-red-700')}
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                      削除
                    </ContextMenu.Item>
                  </ContextMenu.Content>
                </ContextMenu.Portal>
              </ContextMenu.Root>
              {open && renderFolders(folder.id, depth + 1)}
            </li>
          );
        })}
      </ul>
    );
  }

  const deleting = action?.kind === 'delete' ? action.folder : null;
  const deletingSubfolders = deleting ? folderDescendantIds(deleting.id, folderList).length : 0;
  const deletingNotes = deleting
    ? noteList.filter(
        (note) =>
          note.folderId !== null &&
          [deleting.id, ...folderDescendantIds(deleting.id, folderList)].includes(note.folderId),
      ).length
    : 0;

  return (
    <section aria-labelledby="sidebar-notes-heading" className="space-y-2">
      <div className="flex items-center justify-between pr-1">
        <h2 id="sidebar-notes-heading" className={headingClassName}>
          Notes
        </h2>
        <div className="flex items-center">
          <button
            type="button"
            aria-label="フォルダを追加"
            title="フォルダを追加"
            onClick={() => {
              setAction({ kind: 'create', parent: null });
            }}
            className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-paper hover:text-ink"
          >
            <Folder aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label="ノートを追加"
            title="ノートを追加"
            onClick={() => {
              newNote(null);
            }}
            className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-paper hover:text-ink"
          >
            <Plus aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>

      <ul className="space-y-0.5">
        <li>
          <SidebarLink
            to="/notes"
            end
            icon={<Notebook />}
            onNavigate={onNavigate}
            count={noteList.length}
            countLabel="ノート"
          >
            すべてのノート
          </SidebarLink>
        </li>
      </ul>
      {folders.status === 'error' ? (
        <p className="px-2.5 py-1.5 text-xs text-red-800">フォルダを読み込めませんでした</p>
      ) : (
        renderFolders(null, 0)
      )}

      <FolderNameDialog
        open={action?.kind === 'create' || action?.kind === 'rename'}
        onOpenChange={(open) => {
          if (!open) setAction(null);
        }}
        title={
          action?.kind === 'rename'
            ? 'フォルダの名前を変更'
            : action?.kind === 'create' && action.parent !== null
              ? `「${action.parent.name}」の中にフォルダを追加`
              : 'フォルダを追加'
        }
        initialName={action?.kind === 'rename' ? action.folder.name : ''}
        submitLabel={action?.kind === 'rename' ? '変更する' : '追加する'}
        onSubmit={async (name) => {
          if (action?.kind === 'rename') {
            await repositories.noteFolders.update(action.folder.id, { name });
            return;
          }
          if (action?.kind !== 'create') return;
          const folder = await repositories.noteFolders.create({
            name,
            parentId: action.parent?.id ?? null,
          });
          // 親を閉じていたら開いて、追加したフォルダが見えるようにする
          if (action.parent !== null && collapsed.has(action.parent.id)) toggle(action.parent.id);
          showToast({ message: `フォルダ「${folder.name}」を追加しました` });
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setAction(null);
        }}
        title={`フォルダ「${deleting?.name ?? ''}」を削除`}
        description={`${
          deletingSubfolders > 0
            ? `中のフォルダ ${String(deletingSubfolders)} 個も削除します。`
            : ''
        }${
          deletingNotes > 0
            ? `中のノート ${String(deletingNotes)} 件は消さずに、${deleting?.parentId ? '1 つ上のフォルダ' : '「フォルダなし」'}へ移します。`
            : ''
        }この操作は元に戻せません。`}
        confirmLabel="削除する"
        danger
        onConfirm={async () => {
          if (deleting === null) return;
          const removed = [deleting.id, ...folderDescendantIds(deleting.id, folderList)];
          await repositories.noteFolders.remove(deleting.id);
          showToast({ message: `フォルダ「${deleting.name}」を削除しました` });
          // 開いていたフォルダを消したら「すべてのノート」へ
          if (removed.some((id) => location.pathname === `/notes/folders/${id}`)) {
            void navigate('/notes');
          }
        }}
      />
    </section>
  );
}

/** そのフォルダに直接入っているノートの数 */
function countNotes(notes: readonly Note[], folderId: string): number {
  return notes.filter((note) => note.folderId === folderId).length;
}
