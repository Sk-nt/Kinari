import { Link, useNavigate, useParams } from 'react-router';
import {
  FolderSimpleIcon as Folder,
  NoteIcon as Notebook,
  PlusIcon as Plus,
} from '../../components/icons';
import { PageHeader } from '../../components/PageHeader';
import { ACCENT_BUTTON_CLASS } from '../../components/ui/accentButton';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { childFolders, folderPath, noteTitle } from '../../domain/notes';
import { createNoteAndOpen } from '../../features/notes/noteActions';
import { excerpt, formatUpdatedAt } from '../../features/notes/format';
import { useNoteFolders, useNotes } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { PageContainer } from './PageContainer';

/** ノートの一覧。フォルダを選んでいればそのフォルダの中（中のフォルダも出す）、なければすべてのノート */
export function NotesPage() {
  const { folderId } = useParams();
  const notes = useNotes();
  const folders = useNoteFolders();
  const repositories = useRepositories();
  const navigate = useNavigate();

  if (notes.status === 'error' || folders.status === 'error') {
    return (
      <PageContainer>
        <ErrorState title="ノートを読み込めませんでした" />
      </PageContainer>
    );
  }
  if (notes.status === 'loading' || folders.status === 'loading') {
    return (
      <PageContainer>
        <LoadingState />
      </PageContainer>
    );
  }

  const folder = folderId === undefined ? undefined : folders.data.find((f) => f.id === folderId);
  if (folderId !== undefined && folder === undefined) {
    return (
      <PageContainer>
        <EmptyState
          icon={<Folder />}
          title="フォルダが見つかりません"
          description="削除された可能性があります。"
          action={<Link to="/notes">すべてのノートへ</Link>}
        />
      </PageContainer>
    );
  }

  const path = folder ? folderPath(folder.id, folders.data) : [];
  const subfolders = folder ? childFolders(folder.id, folders.data) : [];
  const list = folder ? notes.data.filter((note) => note.folderId === folder.id) : notes.data;
  const folderNames = new Map(folders.data.map((f) => [f.id, f.name]));
  const title = folder ? folder.name : 'すべてのノート';

  const addButton = (
    <button
      type="button"
      onClick={() => {
        createNoteAndOpen(repositories, navigate, { folderId: folder?.id ?? null });
      }}
      className={ACCENT_BUTTON_CLASS}
    >
      <Plus aria-hidden="true" className="size-4 shrink-0" />
      新しいノート
    </button>
  );

  return (
    <PageContainer>
      {path.length > 1 && (
        <nav aria-label="フォルダの場所" className="mb-1 text-xs text-ink-muted">
          <ol className="flex flex-wrap items-center gap-1">
            {path.slice(0, -1).map((f) => (
              <li key={f.id} className="flex items-center gap-1">
                <Link to={`/notes/folders/${f.id}`} className="hover:text-ink hover:underline">
                  {f.name}
                </Link>
                <span aria-hidden="true">/</span>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <PageHeader title={title} actions={addButton} />

      {subfolders.length > 0 && (
        <section aria-label="中のフォルダ" className="mb-6">
          <ul className="flex flex-wrap gap-2">
            {subfolders.map((f) => (
              <li key={f.id}>
                <Link
                  to={`/notes/folders/${f.id}`}
                  className="inline-flex min-h-9 items-center gap-2 rounded-md border border-line bg-paper-raised px-3 text-sm text-ink hover:bg-paper-sunken"
                >
                  <Folder aria-hidden="true" className="size-4 text-ink-muted" />
                  {f.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {list.length === 0 ? (
        <EmptyState
          icon={<Notebook />}
          title={folder ? 'このフォルダにノートはありません' : 'ノートはまだありません'}
          description="「新しいノート」から書き始められます。"
          action={addButton}
        />
      ) : (
        <ul aria-label={`${title}のノート`} className="divide-y divide-line border-y border-line">
          {list.map((note) => {
            const text = excerpt(note.body);
            const folderName = note.folderId === null ? null : folderNames.get(note.folderId);
            return (
              <li key={note.id}>
                <Link
                  to={`/notes/${note.id}`}
                  className="block space-y-1 px-2 py-3 hover:bg-paper-sunken"
                >
                  <span className="block truncate text-sm font-medium text-ink">
                    {noteTitle(note)}
                  </span>
                  {text !== '' && (
                    <span className="block truncate text-xs text-ink-muted">{text}</span>
                  )}
                  <span className="flex flex-wrap gap-x-3 text-xs text-ink-muted">
                    <span>{`更新 ${formatUpdatedAt(note.updatedAt)}`}</span>
                    {!folder && folderName !== undefined && folderName !== null && (
                      <span>{folderName}</span>
                    )}
                    {note.taskIds.length > 0 && (
                      <span>{`関連タスク ${String(note.taskIds.length)} 件`}</span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </PageContainer>
  );
}
