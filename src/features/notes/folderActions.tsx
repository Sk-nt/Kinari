import * as ContextMenu from '@radix-ui/react-context-menu';
import { useLocation, useNavigate } from 'react-router';
import {
  FolderSimpleIcon as Folder,
  PencilSimpleIcon as Pencil,
  PlusIcon as Plus,
  TrashIcon as Trash2,
} from '../../components/icons';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { folderDescendantIds } from '../../domain/notes';
import type { Note, NoteFolder } from '../../domain/types';
import { cx } from '../../lib/cx';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast } from '../../state/toastStore';
import { FolderNameDialog } from './FolderNameDialog';

export const MENU_ITEM_CLASS =
  'flex min-h-8 cursor-pointer items-center gap-2 rounded px-2 text-sm text-ink outline-none select-none data-[disabled]:cursor-default data-[disabled]:opacity-40 data-[highlighted]:bg-paper-sunken';
export const MENU_CONTENT_CLASS =
  'z-40 min-w-44 rounded-lg bg-paper-raised p-1 shadow-xl ring-1 ring-line';

/** フォルダの追加・名前の変更・削除の、いま開いているダイアログ */
export type FolderAction =
  | { kind: 'create'; parent: NoteFolder | null }
  | { kind: 'rename'; folder: NoteFolder }
  | { kind: 'delete'; folder: NoteFolder };

/** フォルダの右クリックメニューの項目（サイドバーとノートの一覧で共通） */
export function FolderMenuItems({
  folder,
  onNewNote,
  onAction,
}: {
  folder: NoteFolder;
  onNewNote: () => void;
  onAction: (action: FolderAction) => void;
}) {
  return (
    <>
      <ContextMenu.Item onSelect={onNewNote} className={MENU_ITEM_CLASS}>
        <Plus aria-hidden="true" className="size-4" />
        ノートを追加
      </ContextMenu.Item>
      <ContextMenu.Item
        onSelect={() => {
          onAction({ kind: 'create', parent: folder });
        }}
        className={MENU_ITEM_CLASS}
      >
        <Folder aria-hidden="true" className="size-4" />
        フォルダを追加
      </ContextMenu.Item>
      <ContextMenu.Item
        onSelect={() => {
          onAction({ kind: 'rename', folder });
        }}
        className={MENU_ITEM_CLASS}
      >
        <Pencil aria-hidden="true" className="size-4" />
        名前を変更
      </ContextMenu.Item>
      <ContextMenu.Item
        onSelect={() => {
          onAction({ kind: 'delete', folder });
        }}
        className={cx(MENU_ITEM_CLASS, 'text-red-700')}
      >
        <Trash2 aria-hidden="true" className="size-4" />
        削除
      </ContextMenu.Item>
    </>
  );
}

/** フォルダの追加・名前の変更・削除のダイアログ */
export function FolderActionDialogs({
  action,
  onClose,
  folders,
  notes,
  onCreated,
}: {
  action: FolderAction | null;
  onClose: () => void;
  folders: readonly NoteFolder[];
  notes: readonly Note[];
  /** フォルダを追加したあとにすること（親を開くなど） */
  onCreated?: (folder: NoteFolder) => void;
}) {
  const repositories = useRepositories();
  const navigate = useNavigate();
  const location = useLocation();

  const deleting = action?.kind === 'delete' ? action.folder : null;
  const deletingIds = deleting ? [deleting.id, ...folderDescendantIds(deleting.id, folders)] : [];
  const deletingSubfolders = Math.max(0, deletingIds.length - 1);
  const deletingNotes = notes.filter(
    (note) => note.folderId !== null && deletingIds.includes(note.folderId),
  ).length;

  return (
    <>
      <FolderNameDialog
        open={action?.kind === 'create' || action?.kind === 'rename'}
        onOpenChange={(open) => {
          if (!open) onClose();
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
          onCreated?.(folder);
          showToast({ message: `フォルダ「${folder.name}」を追加しました` });
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) onClose();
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
          await repositories.noteFolders.remove(deleting.id);
          showToast({ message: `フォルダ「${deleting.name}」を削除しました` });
          // 開いていたフォルダを消したら「すべてのノート」へ
          if (deletingIds.some((id) => location.pathname === `/notes/folders/${id}`)) {
            void navigate('/notes');
          }
        }}
      />
    </>
  );
}
