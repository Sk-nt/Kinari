import { Link, useNavigate, useParams } from 'react-router';
import {
  FolderSimpleIcon as Folder,
  NoteIcon as Notebook,
  PlusIcon as Plus,
} from '../../components/icons';
import { PageHeader } from '../../components/PageHeader';
import { ACCENT_BUTTON_CLASS } from '../../components/ui/accentButton';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { childFolders, folderPath } from '../../domain/notes';
import { NoteBoard } from '../../features/notes/NoteBoard';
import { createNoteAndOpen } from '../../features/notes/noteActions';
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
  const shownFolders = childFolders(folder?.id ?? null, folders.data);
  const list = folder ? notes.data.filter((note) => note.folderId === folder.id) : notes.data;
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

      {list.length === 0 && shownFolders.length === 0 ? (
        <EmptyState
          icon={<Notebook />}
          title={folder ? 'このフォルダにノートはありません' : 'ノートはまだありません'}
          description="「新しいノート」から書き始められます。"
          action={addButton}
        />
      ) : (
        <NoteBoard
          title={title}
          notes={list}
          allNotes={notes.data}
          folders={folders.data}
          shownFolders={shownFolders}
          showFolderName={!folder}
          emptyNotes={
            <p className="rounded-md border border-dashed border-line px-4 py-8 text-center text-sm text-ink-muted">
              {folder ? 'このフォルダにノートはありません' : 'ノートはまだありません'}
            </p>
          }
        />
      )}
    </PageContainer>
  );
}
