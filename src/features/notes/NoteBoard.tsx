import {
  DndContext,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import * as ContextMenu from '@radix-ui/react-context-menu';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ArrowSquareOutIcon as Open,
  CaretRightIcon as ChevronRight,
  FolderSimpleIcon as Folder,
  PlusIcon as Plus,
  TrashIcon as Trash2,
} from '../../components/icons';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { folderLabel, noteTitle } from '../../domain/notes';
import type { ID, Note, NoteFolder } from '../../domain/types';
import { cx } from '../../lib/cx';
import { useMediaQuery } from '../../state/media';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast } from '../../state/toastStore';
import { reportActionError } from '../tasks/taskActions';
import {
  FolderActionDialogs,
  FolderMenuItems,
  MENU_CONTENT_CLASS,
  MENU_ITEM_CLASS,
  type FolderAction,
} from './folderActions';
import { excerpt, formatUpdatedAt } from './format';
import { createNoteAndOpen } from './noteActions';

const FOLDER_PREFIX = 'folder:';

/**
 * ノートの一覧：上にフォルダのカード、下にノートの縦長のカード。
 * ノートのカードをフォルダのカードへドラッグすると、そのフォルダへ移す。
 * ドラッグできない人は、ノートを開いて「フォルダ」の欄からも移せる
 */
export function NoteBoard({
  title,
  notes,
  allNotes,
  folders,
  currentFolder,
  shownFolders,
  showFolderName,
  emptyMessage,
  empty,
}: {
  title: string;
  notes: readonly Note[];
  /** フォルダの件数を数えるための、すべてのノート */
  allNotes: readonly Note[];
  folders: readonly NoteFolder[];
  /** いま開いているフォルダ（すべてのノートでは null）。右クリックで作るノートやフォルダの入れ先 */
  currentFolder: NoteFolder | null;
  /** カードとして出すフォルダ（すべてのノートでは最上位、フォルダの中ではその子） */
  shownFolders: readonly NoteFolder[];
  /** ノートのカードに入っているフォルダの名前を出すか */
  showFolderName: boolean;
  /** フォルダはあるがノートがないときの文 */
  emptyMessage: string;
  /** フォルダもノートもないときに出すもの */
  empty: ReactNode;
}) {
  const repositories = useRepositories();
  const navigate = useNavigate();
  // 指で操作する画面では、長押しがドラッグと重なるので右クリックのメニューは出さない
  const coarse = useMediaQuery('(pointer: coarse)');
  const [folderAction, setFolderAction] = useState<FolderAction | null>(null);
  const [deletingNote, setDeletingNote] = useState<Note | null>(null);
  // メニューから別の画面へ移るときは、閉じたメニューがカードへフォーカスを戻さないようにする
  // （戻すと、開いたノートのタイトル欄からフォーカスが奪われる）
  const leavingRef = useRef(false);
  const keepFocusWhenLeaving = (event: Event) => {
    if (!leavingRef.current) return;
    leavingRef.current = false;
    event.preventDefault();
  };
  const newNote = (folderId: ID | null) => {
    leavingRef.current = true;
    createNoteAndOpen(repositories, navigate, { folderId });
  };
  const open = (to: string) => {
    leavingRef.current = true;
    void navigate(to);
  };
  // ドラッグ中と置いた直後のクリック（カードの上でボタンを離すと起きる）でノートを開かないようにする。
  // dnd-kit はこのクリックを document で止めるので React の onClick には届かないが、カードはリンクなので
  // ブラウザがそのまま移動してしまう。document より先に通る window の捕捉で既定の動きを止める
  const ignoreClickUntilRef = useRef(0);
  const ignoreClicksWhileDragging = () => {
    ignoreClickUntilRef.current = Number.POSITIVE_INFINITY;
  };
  const ignoreNextClick = () => {
    ignoreClickUntilRef.current = Date.now() + 400;
  };
  useEffect(() => {
    const blockClick = (event: globalThis.MouseEvent) => {
      if (Date.now() < ignoreClickUntilRef.current) event.preventDefault();
    };
    window.addEventListener('click', blockClick, true);
    return () => {
      window.removeEventListener('click', blockClick, true);
    };
  }, []);
  const folderHeadingId = useId();
  const noteHeadingId = useId();

  const sensors = useSensors(
    // マウスは少し動かしてからドラッグを始める（クリックで開くのと区別するため）
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // 指は長押しで持ち上げる（ふつうに触って動かしたときは画面をスクロールできるように）
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  const folderNames = useMemo(() => new Map(folders.map((f) => [f.id, f.name])), [folders]);
  // フォルダの件数は、そのフォルダに直接入っているノートの数（サイドバーと同じ）
  const counts = useMemo(() => {
    const map = new Map<ID, number>();
    for (const note of allNotes) {
      if (note.folderId !== null) map.set(note.folderId, (map.get(note.folderId) ?? 0) + 1);
    }
    return map;
  }, [allNotes]);

  const noteName = (id: UniqueIdentifier) => {
    const note = notes.find((n) => n.id === String(id));
    return note ? noteTitle(note) : 'ノート';
  };
  const folderName = (id: UniqueIdentifier | undefined) =>
    id === undefined ? undefined : folderNames.get(String(id).slice(FOLDER_PREFIX.length));

  const announcements: Announcements = {
    onDragStart: ({ active }) => `「${noteName(active.id)}」を持ち上げました。`,
    onDragOver: ({ active, over }) => {
      const name = folderName(over?.id);
      return name === undefined
        ? undefined
        : `「${noteName(active.id)}」をフォルダ「${name}」の上に動かしています。`;
    },
    onDragEnd: ({ active, over }) => {
      const name = folderName(over?.id);
      return name === undefined
        ? `「${noteName(active.id)}」を元の場所に戻しました。`
        : `「${noteName(active.id)}」をフォルダ「${name}」に入れました。`;
    },
    onDragCancel: ({ active }) =>
      `移動を取り消し、「${noteName(active.id)}」を元の場所に戻しました。`,
  };

  function moveNote(note: Note, folderId: ID | null) {
    if (note.folderId === folderId) return;
    const name = folderId === null ? undefined : folderNames.get(folderId);
    if (folderId !== null && name === undefined) return;
    repositories.notes
      .update(note.id, { folderId })
      .then(() => {
        showToast({
          message:
            name === undefined
              ? `「${noteTitle(note)}」を「フォルダなし」に移しました`
              : `「${noteTitle(note)}」をフォルダ「${name}」に移しました`,
        });
      })
      .catch((error: unknown) => {
        reportActionError(error, 'ノートを移せませんでした。もう一度お試しください');
      });
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    ignoreNextClick();
    if (!over) return;
    const note = notes.find((n) => n.id === String(active.id));
    if (note) moveNote(note, String(over.id).slice(FOLDER_PREFIX.length));
  }

  const moveTargets = useMemo(
    () => [
      { id: null, label: 'フォルダなし' },
      ...folders
        .map((folder) => ({ id: folder.id, label: folderLabel(folder.id, folders) }))
        .sort((a, b) => a.label.localeCompare(b.label, 'ja')),
    ],
    [folders],
  );

  const cardMenus = {
    disabled: coarse,
    contentProps: { collisionPadding: 8, onCloseAutoFocus: keepFocusWhenLeaving },
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={ignoreClicksWhileDragging}
      onDragEnd={handleDragEnd}
      onDragCancel={ignoreNextClick}
      accessibility={{ announcements }}
    >
      <ContextMenu.Root>
        {/* カードのない所を右クリック（キーボードでは Shift＋F10）すると、ノートやフォルダを作れる */}
        <ContextMenu.Trigger asChild disabled={coarse}>
          <div className="min-h-[60vh] space-y-8">
            {notes.length === 0 && shownFolders.length === 0 ? (
              empty
            ) : (
              <>
                {shownFolders.length > 0 && (
                  <section aria-labelledby={folderHeadingId} className="space-y-3">
                    <h2 id={folderHeadingId} className="text-sm font-medium text-ink-muted">
                      フォルダ
                    </h2>
                    <ul className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-3">
                      {shownFolders.map((folder) => (
                        <li key={folder.id}>
                          <ContextMenu.Root>
                            <ContextMenu.Trigger
                              asChild
                              disabled={cardMenus.disabled}
                              onContextMenu={stopToParentMenu}
                            >
                              {/* カードはドラッグの受け皿を持つので、メニューは外側の箱で受ける */}
                              <div>
                                <FolderCard folder={folder} count={counts.get(folder.id) ?? 0} />
                              </div>
                            </ContextMenu.Trigger>
                            <ContextMenu.Portal>
                              <ContextMenu.Content
                                aria-label={`フォルダ「${folder.name}」の操作`}
                                className={MENU_CONTENT_CLASS}
                                {...cardMenus.contentProps}
                              >
                                <ContextMenu.Item
                                  onSelect={() => {
                                    open(`/notes/folders/${folder.id}`);
                                  }}
                                  className={MENU_ITEM_CLASS}
                                >
                                  <Open aria-hidden="true" className="size-4" />
                                  開く
                                </ContextMenu.Item>
                                <FolderMenuItems
                                  folder={folder}
                                  onNewNote={() => {
                                    newNote(folder.id);
                                  }}
                                  onAction={setFolderAction}
                                />
                              </ContextMenu.Content>
                            </ContextMenu.Portal>
                          </ContextMenu.Root>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <section aria-labelledby={noteHeadingId} className="space-y-3">
                  <h2 id={noteHeadingId} className="text-sm font-medium text-ink-muted">
                    ノート
                  </h2>
                  {notes.length === 0 ? (
                    <p className="rounded-md border border-dashed border-line px-4 py-8 text-center text-sm text-ink-muted">
                      {emptyMessage}
                    </p>
                  ) : (
                    <ul
                      aria-label={`${title}のノート`}
                      className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3"
                    >
                      {notes.map((note) => (
                        <li key={note.id}>
                          <ContextMenu.Root>
                            <ContextMenu.Trigger
                              asChild
                              disabled={cardMenus.disabled}
                              onContextMenu={stopToParentMenu}
                            >
                              <div>
                                <NoteCard
                                  note={note}
                                  folderName={
                                    showFolderName && note.folderId !== null
                                      ? folderNames.get(note.folderId)
                                      : undefined
                                  }
                                />
                              </div>
                            </ContextMenu.Trigger>
                            <ContextMenu.Portal>
                              <ContextMenu.Content
                                aria-label={`ノート「${noteTitle(note)}」の操作`}
                                className={MENU_CONTENT_CLASS}
                                {...cardMenus.contentProps}
                              >
                                <ContextMenu.Item
                                  onSelect={() => {
                                    open(`/notes/${note.id}`);
                                  }}
                                  className={MENU_ITEM_CLASS}
                                >
                                  <Open aria-hidden="true" className="size-4" />
                                  開く
                                </ContextMenu.Item>
                                <ContextMenu.Sub>
                                  <ContextMenu.SubTrigger className={MENU_ITEM_CLASS}>
                                    <Folder aria-hidden="true" className="size-4" />
                                    <span className="flex-1">フォルダへ移動</span>
                                    <ChevronRight aria-hidden="true" className="size-4" />
                                  </ContextMenu.SubTrigger>
                                  <ContextMenu.Portal>
                                    <ContextMenu.SubContent
                                      aria-label="移動先のフォルダ"
                                      collisionPadding={8}
                                      className={cx(
                                        MENU_CONTENT_CLASS,
                                        'max-h-72 max-w-72 overflow-y-auto',
                                      )}
                                    >
                                      {moveTargets.map((target) => (
                                        <ContextMenu.Item
                                          key={target.id ?? ''}
                                          disabled={target.id === note.folderId}
                                          onSelect={() => {
                                            moveNote(note, target.id);
                                          }}
                                          className={MENU_ITEM_CLASS}
                                        >
                                          <span className="truncate">{target.label}</span>
                                        </ContextMenu.Item>
                                      ))}
                                    </ContextMenu.SubContent>
                                  </ContextMenu.Portal>
                                </ContextMenu.Sub>
                                <ContextMenu.Item
                                  onSelect={() => {
                                    setDeletingNote(note);
                                  }}
                                  className={cx(MENU_ITEM_CLASS, 'text-red-700')}
                                >
                                  <Trash2 aria-hidden="true" className="size-4" />
                                  削除
                                </ContextMenu.Item>
                              </ContextMenu.Content>
                            </ContextMenu.Portal>
                          </ContextMenu.Root>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </>
            )}
          </div>
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Content
            aria-label={currentFolder ? `フォルダ「${currentFolder.name}」の操作` : 'ノートの操作'}
            className={MENU_CONTENT_CLASS}
            {...cardMenus.contentProps}
          >
            <ContextMenu.Item
              onSelect={() => {
                newNote(currentFolder?.id ?? null);
              }}
              className={MENU_ITEM_CLASS}
            >
              <Plus aria-hidden="true" className="size-4" />
              新しいノート
            </ContextMenu.Item>
            <ContextMenu.Item
              onSelect={() => {
                setFolderAction({ kind: 'create', parent: currentFolder });
              }}
              className={MENU_ITEM_CLASS}
            >
              <Folder aria-hidden="true" className="size-4" />
              フォルダを追加
            </ContextMenu.Item>
          </ContextMenu.Content>
        </ContextMenu.Portal>
      </ContextMenu.Root>

      <FolderActionDialogs
        action={folderAction}
        onClose={() => {
          setFolderAction(null);
        }}
        folders={folders}
        notes={allNotes}
      />
      <ConfirmDialog
        open={deletingNote !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setDeletingNote(null);
        }}
        title={`ノート「${deletingNote ? noteTitle(deletingNote) : ''}」を削除`}
        description="ノートを削除します。紐づけたタスクは残ります。この操作は元に戻せません。"
        confirmLabel="削除する"
        danger
        onConfirm={async () => {
          if (deletingNote === null) return;
          await repositories.notes.remove(deletingNote.id);
          showToast({ message: `ノート「${noteTitle(deletingNote)}」を削除しました` });
        }}
      />
    </DndContext>
  );
}

/** カードの右クリックで、外側（カードのない所）のメニューまで開かないようにする */
function stopToParentMenu(event: MouseEvent) {
  event.stopPropagation();
}

function FolderCard({ folder, count }: { folder: NoteFolder; count: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: `${FOLDER_PREFIX}${folder.id}` });
  return (
    <Link
      ref={setNodeRef}
      to={`/notes/folders/${folder.id}`}
      className={cx(
        'flex min-h-14 items-center gap-3 rounded-lg border bg-paper-raised px-4 py-3 text-sm text-ink transition-colors hover:bg-paper-sunken',
        isOver ? 'border-ai bg-ai-soft ring-2 ring-ai' : 'border-line',
      )}
    >
      <Folder aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
      <span className="min-w-0 flex-1 truncate font-medium">{folder.name}</span>
      <span className="shrink-0 text-xs text-ink-muted">{`ノート ${String(count)} 件`}</span>
    </Link>
  );
}

function NoteCard({ note, folderName }: { note: Note; folderName: string | undefined }) {
  const { setNodeRef, listeners, transform, isDragging } = useDraggable({ id: note.id });
  const text = excerpt(note.body, 240);
  return (
    <Link
      ref={setNodeRef}
      to={`/notes/${note.id}`}
      // 名前はカードの中の文字そのもの（タイトルが先頭。見えている文字と名前を食い違わせない）
      // ドラッグはマウスと指だけ（キーボードでは、ノートを開いて「フォルダ」の欄から移す）
      {...listeners}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cx(
        'flex aspect-[3/4] flex-col gap-2 overflow-hidden rounded-lg border border-line bg-paper-raised p-4 transition-shadow hover:shadow-md',
        isDragging && 'relative z-20 cursor-grabbing opacity-90 shadow-lg',
      )}
    >
      <span className="line-clamp-2 text-sm font-medium text-ink">{noteTitle(note)}</span>
      <span className="line-clamp-8 flex-1 text-xs leading-relaxed text-ink-muted">{text}</span>
      <span className="flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-ink-muted">
        <span>{`更新 ${formatUpdatedAt(note.updatedAt)}`}</span>
        {folderName !== undefined && <span>{folderName}</span>}
        {note.taskIds.length > 0 && <span>{`関連タスク ${String(note.taskIds.length)} 件`}</span>}
      </span>
    </Link>
  );
}
