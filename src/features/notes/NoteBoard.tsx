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
import { useId, useMemo, useRef, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { FolderSimpleIcon as Folder } from '../../components/icons';
import { noteTitle } from '../../domain/notes';
import type { ID, Note, NoteFolder } from '../../domain/types';
import { cx } from '../../lib/cx';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast } from '../../state/toastStore';
import { reportActionError } from '../tasks/taskActions';
import { excerpt, formatUpdatedAt } from './format';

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
  shownFolders,
  showFolderName,
  emptyNotes,
}: {
  title: string;
  notes: readonly Note[];
  /** フォルダの件数を数えるための、すべてのノート */
  allNotes: readonly Note[];
  folders: readonly NoteFolder[];
  /** カードとして出すフォルダ（すべてのノートでは最上位、フォルダの中ではその子） */
  shownFolders: readonly NoteFolder[];
  /** ノートのカードに入っているフォルダの名前を出すか */
  showFolderName: boolean;
  emptyNotes: ReactNode;
}) {
  const repositories = useRepositories();
  // 置いた直後のクリック（カードの上で指を離したときに起きる）でノートを開かないよう、少しのあいだ無視する
  const ignoreClickUntilRef = useRef(0);
  const ignoreNextClick = () => {
    ignoreClickUntilRef.current = Date.now() + 400;
  };
  const handleCardClick = (event: MouseEvent) => {
    if (Date.now() < ignoreClickUntilRef.current) event.preventDefault();
  };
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

  function handleDragEnd({ active, over }: DragEndEvent) {
    ignoreNextClick();
    if (!over) return;
    const folderId = String(over.id).slice(FOLDER_PREFIX.length);
    const note = notes.find((n) => n.id === String(active.id));
    const name = folderNames.get(folderId);
    if (!note || name === undefined || note.folderId === folderId) return;
    repositories.notes
      .update(note.id, { folderId })
      .then(() => {
        showToast({ message: `「${noteTitle(note)}」をフォルダ「${name}」に移しました` });
      })
      .catch((error: unknown) => {
        reportActionError(error, 'ノートを移せませんでした。もう一度お試しください');
      });
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragEnd={handleDragEnd}
      onDragCancel={ignoreNextClick}
      accessibility={{ announcements }}
    >
      <div className="space-y-8">
        {shownFolders.length > 0 && (
          <section aria-labelledby={folderHeadingId} className="space-y-3">
            <h2 id={folderHeadingId} className="text-sm font-medium text-ink-muted">
              フォルダ
            </h2>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-3">
              {shownFolders.map((folder) => (
                <li key={folder.id}>
                  <FolderCard folder={folder} count={counts.get(folder.id) ?? 0} />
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
            emptyNotes
          ) : (
            <ul
              aria-label={`${title}のノート`}
              className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3"
            >
              {notes.map((note) => (
                <li key={note.id}>
                  <NoteCard
                    note={note}
                    onClick={handleCardClick}
                    folderName={
                      showFolderName && note.folderId !== null
                        ? folderNames.get(note.folderId)
                        : undefined
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </DndContext>
  );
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

function NoteCard({
  note,
  folderName,
  onClick,
}: {
  note: Note;
  folderName: string | undefined;
  onClick: (event: MouseEvent) => void;
}) {
  const { setNodeRef, listeners, transform, isDragging } = useDraggable({ id: note.id });
  const text = excerpt(note.body, 240);
  return (
    <Link
      ref={setNodeRef}
      to={`/notes/${note.id}`}
      // 名前はカードの中の文字そのもの（タイトルが先頭。見えている文字と名前を食い違わせない）
      // ドラッグはマウスと指だけ（キーボードでは、ノートを開いて「フォルダ」の欄から移す）
      {...listeners}
      onClick={onClick}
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
