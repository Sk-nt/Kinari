import { Link, useNavigate } from 'react-router';
import { PlusIcon as Plus } from '../../components/icons';
import { pagesOf } from '../../domain/notes';
import type { Note } from '../../domain/types';
import { cx } from '../../lib/cx';
import { useRepositories } from '../../state/repositoriesContext';
import { excerpt } from './format';
import { createNoteAndOpen } from './noteActions';

function pageTitle(note: Note, isRoot: boolean): string {
  if (note.title.trim() !== '') return note.title;
  return isRoot ? '無題のノート' : '無題のページ';
}

/**
 * ノートの設定パネルの「ページ」。親のノートと、その中のページを並べ、
 * 押すとそのページを開く（タイトルと本文の始めを小さく見せる）。ページの中ではページを作らず、親に足す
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

  return (
    <section aria-labelledby="note-pages-heading" className="space-y-2">
      <div className="flex items-center justify-between">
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
        <ul className="space-y-1">
          {items.map((item) => {
            const isRoot = item.id === root.id;
            const isCurrent = item.id === current.id;
            const preview = excerpt(item.body, 60);
            return (
              <li key={item.id}>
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
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
