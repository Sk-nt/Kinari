import * as Dialog from '@radix-ui/react-dialog';
import { TrashIcon as Trash2, XIcon as X } from '../../../components/icons';
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '../../../components/ui/Button';
import { ErrorState, LoadingState } from '../../../components/ui/States';
import type { StatusDef, Tag, Task } from '../../../domain/types';
import { Toaster } from '../../../components/ui/Toaster';
import { useStatuses, useTags, useTasks } from '../../../state/liveData';
import { useRepositories } from '../../../state/repositoriesContext';
import { restorePanelFocus, useTaskPanel } from '../../../state/taskPanel';
import { showToast } from '../../../state/toastStore';
import { deleteTaskWithUndo, reportActionError } from '../taskActions';
import { MarkdownField } from './MarkdownField';

import { RelatedNotes } from './RelatedNotes';
import { SubtaskSection } from './SubtaskSection';
import { TaskProperties } from './TaskProperties';

function TitleField({ task }: { task: Task }) {
  const repositories = useRepositories();
  const [draft, setDraft] = useState(task.title);

  function commit() {
    const next = draft.trim();
    if (next === task.title) return;
    if (next === '') {
      setDraft(task.title);
      showToast({ message: 'タイトルを空にはできません', tone: 'error' });
      return;
    }
    repositories.tasks.update(task.id, { title: next }).catch((error: unknown) => {
      reportActionError(error, 'タイトルを保存できませんでした。もう一度お試しください');
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // タイトルは 1 行：Enter で確定する
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  return (
    <input
      value={draft}
      aria-label="タイトル"
      placeholder="無題"
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onBlur={commit}
      onKeyDown={handleKeyDown}
      className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 text-lg font-semibold text-ink placeholder:text-ink-muted/60 hover:border-line focus:border-line focus:bg-paper-raised"
    />
  );
}

/**
 * タスクの詳細（小窓）。上のバーにタイトル、その下の 1 列に、ステータス・日付などの項目、メモ、
 * サブタスク、関連ノート、削除を上から順に並べ、全体をスクロールする
 */
function TaskDetail({
  task,
  allTasks,
  statuses,
  tags,
  onClose,
}: {
  task: Task;
  allTasks: readonly Task[];
  statuses: readonly StatusDef[];
  tags: readonly Tag[];
  onClose: () => void;
}) {
  const repositories = useRepositories();
  return (
    <>
      <TopBar>
        <Dialog.Title className="sr-only">{task.title === '' ? '無題' : task.title}</Dialog.Title>
        <TitleField task={task} />
      </TopBar>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="w-full space-y-8 px-4 py-5 sm:px-6">
          <section aria-label="タスクの設定">
            <TaskProperties task={task} statuses={statuses} tags={tags} />
          </section>
          <MarkdownField task={task} />
          <SubtaskSection task={task} allTasks={allTasks} statuses={statuses} />
          <RelatedNotes task={task} />
          <div className="border-t border-line pt-4">
            <Button
              className="text-red-700"
              onClick={() => {
                onClose();
                void deleteTaskWithUndo(repositories, task);
              }}
            >
              <Trash2 aria-hidden="true" className="size-4" />
              このタスクを削除
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}

/** 上のバー。左に閉じるボタン、続けてタイトルなど */
function TopBar({ children }: { children?: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-line bg-paper px-3 py-2 sm:px-5">
      <Dialog.Close asChild>
        <Button variant="ghost" aria-label="詳細を閉じる" title="閉じる" className="shrink-0 px-2">
          <X aria-hidden="true" className="size-5" />
        </Button>
      </Dialog.Close>
      {children}
    </div>
  );
}

function TaskDetailContent({ taskId, onClose }: { taskId: string; onClose: () => void }) {
  const tasks = useTasks();
  const statuses = useStatuses();
  const tags = useTags();

  if (tasks.status === 'error' || statuses.status === 'error' || tags.status === 'error') {
    return (
      <>
        <TopBar />
        <Dialog.Title className="sr-only">タスクを表示できません</Dialog.Title>
        <ErrorState
          title="タスクを読み込めませんでした"
          description="ページを再読み込みしてください。"
        />
      </>
    );
  }
  if (tasks.status === 'loading' || statuses.status === 'loading' || tags.status === 'loading') {
    return (
      <>
        <TopBar />
        <Dialog.Title className="sr-only">タスクの詳細</Dialog.Title>
        <LoadingState />
      </>
    );
  }

  const task = tasks.data.find((t) => t.id === taskId);
  if (!task) {
    return (
      <>
        <TopBar />
        <div className="mx-auto max-w-sm px-6 py-16 text-center">
          <Dialog.Title className="text-base font-medium text-ink">
            タスクが見つかりません
          </Dialog.Title>
          <p className="mt-2 text-sm text-ink-muted">
            削除されたか、URL が正しくない可能性があります。
          </p>
        </div>
      </>
    );
  }

  // タスクが切り替わったら入力中の状態を作り直す
  return (
    <TaskDetail
      key={task.id}
      task={task}
      allTasks={tasks.data}
      statuses={statuses.data}
      tags={tags.data}
      onClose={onClose}
    />
  );
}

/** タスクの詳細の小窓（ブラウザの「戻る」か、閉じるボタン・Esc・小窓の外を押すと一覧へ戻る） */
export function TaskDetailPanel() {
  const { openTaskId, closeTask } = useTaskPanel();
  return (
    <Dialog.Root
      open={openTaskId !== null}
      onOpenChange={(open) => {
        if (!open) closeTask();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          aria-describedby={undefined}
          // 通知の「元に戻す」を押しても、フォーカスが通知へ移っても閉じない
          onInteractOutside={(event) => {
            if (event.target instanceof Element && event.target.closest('[data-toaster]')) {
              event.preventDefault();
            }
          }}
          onCloseAutoFocus={(event) => {
            // 開いたカードへフォーカスを戻す（キーボードで続けて操作できるように）
            if (restorePanelFocus()) event.preventDefault();
          }}
          // 予定と同じく、画面の中央の小窓で編集する（2026-12-17 の依頼）。狭い画面では全体を使う
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-paper shadow-2xl ring-1 ring-line focus:outline-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-[min(90dvh,56rem)] sm:w-[calc(100%-2rem)] sm:max-w-3xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl"
        >
          {openTaskId !== null && <TaskDetailContent taskId={openTaskId} onClose={closeTask} />}
          {/* 通知は詳細の中に出す（外に出すと、通知を押したときに詳細の外の操作とみなされて閉じる） */}
          <Toaster />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
