import type { DragEvent } from 'react';
import { eventTitle } from '../../domain/events';
import type { DateOnly } from '../../domain/types';
import { useEvents } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast, showUndoToast } from '../../state/toastStore';
import { reportActionError } from '../tasks/taskActions';
import {
  EVENT_DRAG_TYPE,
  copyInput,
  daysBetween,
  isRepeating,
  shiftDate,
  type EventDragData,
} from './eventCopy';

/** Ctrl（Mac は ⌘）を押しながらなら複写 */
export function wantsCopy(event: { ctrlKey: boolean; metaKey: boolean }): boolean {
  return event.ctrlKey || event.metaKey;
}

function readData(event: DragEvent): EventDragData | null {
  try {
    const data: unknown = JSON.parse(event.dataTransfer.getData(EVENT_DRAG_TYPE));
    if (
      typeof data === 'object' &&
      data !== null &&
      'id' in data &&
      'from' in data &&
      typeof data.id === 'string' &&
      typeof data.from === 'string'
    ) {
      return { id: data.id, from: data.from };
    }
  } catch {
    // 予定ではないもの（文字など）を落とした
  }
  return null;
}

/**
 * 並べた日（列）のうち、ポインターのある列の日付。列は要素（currentTarget）の幅を等分したもの
 */
export function dayAtPointer(
  event: { clientX: number; currentTarget: Element },
  days: readonly DateOnly[],
): DateOnly | null {
  const rect = event.currentTarget.getBoundingClientRect();
  if (rect.width === 0 || days.length === 0) return null;
  const column = Math.floor(((event.clientX - rect.left) / rect.width) * days.length);
  return days[Math.min(days.length - 1, Math.max(0, column))] ?? null;
}

/**
 * 予定を日のマスへドラッグして落としたときの動き（2026-12-17）。
 * ふつうは移動、Ctrl（⌘）を押しながらなら複写。drop には落とした場所の日付を渡す
 */
export function useEventDrop() {
  const repositories = useRepositories();
  const events = useEvents();

  function onDragOver(event: DragEvent) {
    if (!event.dataTransfer.types.includes(EVENT_DRAG_TYPE)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = wantsCopy(event) ? 'copy' : 'move';
  }

  function drop(event: DragEvent, date: DateOnly | null) {
    const data = readData(event);
    if (data === null || date === null) return;
    event.preventDefault();
    const target =
      events.status === 'ready' ? events.data.find((e) => e.id === data.id) : undefined;
    if (!target) return;
    const title = eventTitle(target);
    const offset = daysBetween(data.from, date);

    if (wantsCopy(event)) {
      repositories.events
        .create(copyInput(target, shiftDate(data.from, offset)))
        .then((created) => {
          showUndoToast(`予定「${title}」を複写しました`, () =>
            repositories.events.remove(created.id),
          );
        })
        .catch((error: unknown) => {
          reportActionError(error, '予定を複写できませんでした。もう一度お試しください');
        });
      return;
    }
    if (offset === 0) return;
    if (isRepeating(target)) {
      showToast({
        message: '繰り返しの予定は、ドラッグでは日を動かせません。開いて日付を変えてください',
      });
      return;
    }
    const before = { startDate: target.startDate, endDate: target.endDate };
    repositories.events
      .update(target.id, {
        startDate: shiftDate(target.startDate, offset),
        endDate: shiftDate(target.endDate, offset),
      })
      .then(() => {
        showUndoToast(`予定「${title}」を移動しました`, () =>
          repositories.events.update(target.id, before).then(() => undefined),
        );
      })
      .catch((error: unknown) => {
        reportActionError(error, '予定を動かせませんでした。もう一度お試しください');
      });
  }

  return { onDragOver, drop };
}
