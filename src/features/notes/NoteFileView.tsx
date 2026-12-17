import { NodeViewWrapper, type ReactNodeViewProps } from '@tiptap/react';
import { useEffect, useState } from 'react';
import { FileTextIcon as FileText } from '../../components/icons';
import type { StoredNoteFile } from '../../data/repositories';
import { cx } from '../../lib/cx';
import { useRepositories } from '../../state/repositoriesContext';

type FileState = { status: 'loading' } | { status: 'ready'; stored: StoredNoteFile | undefined };

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${String(Math.max(1, Math.round(bytes / 1024)))}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

/** 写真・PDF を 1 件見張る（ほかの端末から届いたら出す） */
function useNoteFile(fileId: string): FileState {
  const repositories = useRepositories();
  const [state, setState] = useState<FileState>({ status: 'loading' });
  useEffect(
    () =>
      repositories.noteFiles.subscribeOne(
        fileId,
        (stored) => {
          setState({ status: 'ready', stored });
        },
        () => {
          setState({ status: 'ready', stored: undefined });
        },
      ),
    [repositories, fileId],
  );
  return state;
}

/** PDF の中身を、ブラウザの PDF 表示で開ける URL（blob:）にする。外すときに URL を消す */
function useBlobUrl(dataUrl: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (dataUrl === null) return;
    let cancelled = false;
    let created: string | null = null;
    void fetch(dataUrl)
      .then((response) => response.blob())
      .then((blob) => {
        if (cancelled) return;
        created = URL.createObjectURL(blob);
        setUrl(created);
      });
    return () => {
      cancelled = true;
      if (created !== null) URL.revokeObjectURL(created);
    };
  }, [dataUrl]);
  return url;
}

/** 本文の中の写真・PDF の見た目 */
export function NoteFileView({ node, selected }: ReactNodeViewProps) {
  const attrs: Record<string, unknown> = node.attrs;
  const fileId = typeof attrs.fileId === 'string' ? attrs.fileId : '';
  const name = typeof attrs.name === 'string' && attrs.name !== '' ? attrs.name : 'ファイル';
  const state = useNoteFile(fileId);
  const stored = state.status === 'ready' ? state.stored : undefined;
  const isPdf = stored ? stored.file.mime === 'application/pdf' : attrs.kind === 'pdf';
  const pdfUrl = useBlobUrl(isPdf && stored ? stored.file.dataUrl : null);

  return (
    <NodeViewWrapper
      data-drag-handle
      contentEditable={false}
      className={cx(
        'my-3 rounded-md',
        selected && 'ring-2 ring-ai ring-offset-2 ring-offset-paper-raised',
      )}
    >
      {state.status === 'loading' ? (
        <div aria-busy="true" className="h-24 rounded-md bg-paper-sunken" />
      ) : !stored ? (
        <p className="rounded-md border border-dashed border-line px-3 py-2 text-sm text-ink-muted">
          {`「${name}」はこの端末にありません（大きな PDF は、入れた端末だけに保存されます）`}
        </p>
      ) : isPdf ? (
        <div className="overflow-hidden rounded-md border border-line">
          <div className="flex items-center gap-2 border-b border-line bg-paper-sunken px-3 py-2 text-sm">
            <FileText aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
            <span className="min-w-0 flex-1 truncate text-ink">{stored.file.name}</span>
            <span className="shrink-0 text-xs text-ink-muted">
              {formatSize(stored.file.size)}
              {stored.local && '・この端末だけ'}
            </span>
            {pdfUrl !== null && (
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-6 shrink-0 items-center rounded px-1.5 text-xs text-ai underline underline-offset-2"
              >
                {`「${stored.file.name}」を開く`}
              </a>
            )}
          </div>
          {pdfUrl !== null && (
            <iframe
              title={`PDF「${stored.file.name}」`}
              src={pdfUrl}
              className="h-96 w-full bg-paper"
            />
          )}
        </div>
      ) : (
        <img
          src={stored.file.dataUrl}
          alt={stored.file.name}
          width={stored.file.width ?? undefined}
          height={stored.file.height ?? undefined}
          className="h-auto max-h-[32rem] max-w-full rounded-md object-contain"
        />
      )}
    </NodeViewWrapper>
  );
}
