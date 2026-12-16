import * as Dialog from '@radix-ui/react-dialog';
import {
  SidebarSimpleIcon as SidebarSimple,
  TrashIcon as Trash2,
  XIcon as X,
} from '../../../components/icons';
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '../../../components/ui/Button';
import { ErrorState, LoadingState } from '../../../components/ui/States';
import type { StatusDef, Tag, Task } from '../../../domain/types';
import { cx } from '../../../lib/cx';
import { Toaster } from '../../../components/ui/Toaster';
import { useMediaQuery } from '../../../state/media';
import { useStatuses, useTags, useTasks } from '../../../state/liveData';
import { useRepositories } from '../../../state/repositoriesContext';
import { restorePanelFocus, useTaskPanel } from '../../../state/taskPanel';
import { showToast } from '../../../state/toastStore';
import { deleteTaskWithUndo, reportActionError } from '../taskActions';
import { MarkdownField } from './MarkdownField';

/** 右のパネル（タスクの設定）を、はじめから横に並べて出す横幅 */
const WIDE_QUERY = '(min-width: 1024px)';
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
 * タスクの詳細（全画面。ノートの編集画面と同じ形）。上のバーにタイトル、中央にメモを広く、
 * 右のパネル（タスクの設定）にステータス・期日・タグ・サブタスクなど。
 * 右のパネルは広い画面でははじめから出し、狭い画面では押したときだけ上に重ねて出す
 */
function TaskDetail({
  task,
  allTasks,
  statuses,
  tags,
  onClose,
  panel,
}: {
  task: Task;
  allTasks: readonly Task[];
  statuses: readonly StatusDef[];
  tags: readonly Tag[];
  onClose: () => void;
  panel: PanelState;
}) {
  const repositories = useRepositories();
  const panelId = useId();
  return (
    <>
      <TopBar>
        <Dialog.Title className="sr-only">{task.title === '' ? '無題' : task.title}</Dialog.Title>
        <TitleField task={task} />
        <Button
          variant="ghost"
          aria-label="タスクの設定"
          title="タスクの設定"
          aria-expanded={panel.shown}
          aria-controls={panel.shown ? panelId : undefined}
          className={cx('shrink-0 px-2', panel.shown && 'bg-paper-sunken text-ink')}
          onClick={() => {
            panel.set(!panel.shown);
          }}
        >
          <SidebarSimple aria-hidden="true" className="size-5 -scale-x-100" />
        </Button>
      </TopBar>
      <div className="relative flex min-h-0 flex-1">
        {/* メモは画面いっぱいに広げ、長いときはメモの中だけをスクロールする */}
        <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
          <MarkdownField task={task} fill />
        </div>
        {panel.shown && (
          <aside
            id={panelId}
            aria-label="タスクの設定"
            className={cx(
              'w-96 max-w-full shrink-0 space-y-6 overflow-y-auto border-l border-line bg-paper px-4 py-4',
              !panel.wide && 'absolute inset-y-0 right-0 z-10 max-w-[90vw] shadow-xl',
            )}
          >
            {!panel.wide && (
              <div className="flex justify-end">
                <Button
                  variant="ghost"
                  aria-label="タスクの設定を閉じる"
                  className="px-2"
                  onClick={() => {
                    panel.set(false);
                  }}
                >
                  <X aria-hidden="true" className="size-4" />
                </Button>
              </div>
            )}
            <TaskProperties task={task} statuses={statuses} tags={tags} />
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
          </aside>
        )}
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

interface PanelState {
  shown: boolean;
  wide: boolean;
  set: (shown: boolean) => void;
}

function TaskDetailContent({
  taskId,
  onClose,
  panel,
}: {
  taskId: string;
  onClose: () => void;
  panel: PanelState;
}) {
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
      panel={panel}
    />
  );
}

/** タスクの詳細。開くと画面全体を使う（ブラウザの「戻る」か、閉じるボタン・Esc で一覧へ戻る） */
export function TaskDetailPanel() {
  const { openTaskId, closeTask } = useTaskPanel();
  const wide = useMediaQuery(WIDE_QUERY);
  const [panelChoice, setPanelChoice] = useState<boolean | null>(null);
  const panel: PanelState = { shown: panelChoice ?? wide, wide, set: setPanelChoice };
  return (
    <Dialog.Root
      open={openTaskId !== null}
      onOpenChange={(open) => {
        if (!open) {
          closeTask();
          setPanelChoice(null);
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          // 通知の「元に戻す」を押しても、フォーカスが通知へ移っても閉じない
          onInteractOutside={(event) => {
            if (event.target instanceof Element && event.target.closest('[data-toaster]')) {
              event.preventDefault();
            }
          }}
          // 狭い画面で右のパネルを重ねているときは、Esc でまずパネルだけを閉じる
          onEscapeKeyDown={(event) => {
            if (!wide && panel.shown) {
              event.preventDefault();
              setPanelChoice(false);
            }
          }}
          onCloseAutoFocus={(event) => {
            // 開いたカードへフォーカスを戻す（キーボードで続けて操作できるように）
            if (restorePanelFocus()) event.preventDefault();
          }}
          className="fixed inset-0 z-50 flex flex-col bg-paper focus:outline-none"
        >
          {openTaskId !== null && (
            <TaskDetailContent taskId={openTaskId} onClose={closeTask} panel={panel} />
          )}
          {/* 通知は詳細の中に出す（外に出すと、通知を押したときに詳細の外の操作とみなされて閉じる） */}
          <Toaster />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
