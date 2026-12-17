import { useState, type KeyboardEvent } from 'react';
import type { NoteFolder } from '../../domain/types';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast } from '../../state/toastStore';
import { reportActionError } from '../tasks/taskActions';

/**
 * 開いたフォルダの見出し。名前をその場で書き換えられる（Enter か欄の外へ出たときに保存、Esc で元に戻す）。
 * 読み上げの見出し（h1）はフォルダの名前のまま残す。
 * 名前がほかの端末で変わったときに書きかけを入れ替えるため、呼ぶ側で key にフォルダの名前を含める
 */
export function FolderTitleInput({ folder }: { folder: NoteFolder }) {
  const repositories = useRepositories();
  const [draft, setDraft] = useState(folder.name);

  function commit() {
    const next = draft.trim();
    if (next === folder.name) return;
    if (next === '') {
      // 空の名前にはできないので、元の名前に戻す
      setDraft(folder.name);
      showToast({ message: 'フォルダの名前は空にできません' });
      return;
    }
    repositories.noteFolders
      .update(folder.id, { name: next })
      .then(() => {
        showToast({ message: `フォルダの名前を「${next}」に変えました` });
      })
      .catch((error: unknown) => {
        setDraft(folder.name);
        reportActionError(error, 'フォルダの名前を変えられませんでした。もう一度お試しください');
      });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setDraft(folder.name);
      // 戻した名前を保存しないよう、書き換えてから欄を出る
      const input = event.currentTarget;
      requestAnimationFrame(() => {
        input.blur();
      });
    }
  }

  return (
    <>
      <h1 className="sr-only">{folder.name}</h1>
      <input
        value={draft}
        aria-label="フォルダの名前"
        title="フォルダの名前（押すと変えられます）"
        onChange={(event) => {
          setDraft(event.target.value);
        }}
        onBlur={commit}
        onKeyDown={handleKeyDown}
        className="-mx-2 min-w-0 rounded-md border border-transparent bg-transparent px-2 py-0.5 text-xl font-semibold tracking-wide text-ink hover:border-line focus:border-line focus:bg-paper-raised"
      />
    </>
  );
}
