import { useEffect, useEffectEvent, useState } from 'react';
import type { Task } from '../../domain/types';
import { useRepositories } from '../../state/repositoriesContext';
import { FolderNameDialog } from '../notes/FolderNameDialog';

/**
 * F2 で、フォーカスのあるタスクのカード（クリックで選んだカード）の名前を変える。
 * 入力中やほかの小窓が開いているときは動かない
 */
export function TaskRenameDialog() {
  const repositories = useRepositories();
  const [task, setTask] = useState<Task | null>(null);

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'F2' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector('[role="dialog"]')) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const card = target.closest('[data-task-opener]');
    const id = card?.getAttribute('data-task-opener');
    if (id === undefined || id === null) return;
    event.preventDefault();
    void repositories.tasks.get(id).then((found) => {
      if (found) setTask(found);
    });
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      handleKeyDown(event);
    };
    window.addEventListener('keydown', listener);
    return () => {
      window.removeEventListener('keydown', listener);
    };
  }, []);

  return (
    <FolderNameDialog
      open={task !== null}
      onOpenChange={(open) => {
        if (!open) setTask(null);
      }}
      title="タスクの名前を変更"
      fieldLabel="タスク名"
      initialName={task?.title ?? ''}
      submitLabel="変更する"
      onSubmit={async (name) => {
        if (task === null) return;
        await repositories.tasks.update(task.id, { title: name });
      }}
    />
  );
}
