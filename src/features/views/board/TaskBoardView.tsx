import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { ColorBadge } from '../../../components/ColorBadge';
import {
  ArrowUpIcon as ArrowUp,
  CheckCircleIcon as CheckCircle,
} from '../../../components/icons';
import {
  groupTasksByStatus,
  planCardMove,
  type BoardColumn as Column,
  type CardMoveResult,
} from '../../../domain/board';
import type { StatusDef, Tag, Task } from '../../../domain/types';
import { sortByOrder } from '../../../domain/order';
import { cx } from '../../../lib/cx';
import { useNow } from '../../../state/clock';
import { useRepositories } from '../../../state/repositoriesContext';
import { useTaskPanel } from '../../../state/taskPanel';
import { saveTaskPatch, setTaskDone } from '../../tasks/taskActions';
import { BoardCard, CardOverlay } from './BoardCard';

const COLUMN_PREFIX = 'column:';
/** 「完了にする」の受け皿（完了を隠す画面で、完了の列の代わりに上に出す） */
const DONE_ZONE_ID = 'done-zone';
const NO_SUBTASKS: readonly Task[] = [];

interface TaskBoardViewProps {
  tasks: readonly Task[];
  statuses: readonly StatusDef[];
  tags: readonly Tag[];
  label: string;
  /** ビューで並び替えをしているか（していれば、列の中の順番は変えられない） */
  sorted?: boolean;
  /** 完了の列を出さず、上に「完了にする」の受け皿を出す（完了したタスクを隠す画面） */
  doneZone?: boolean;
}

interface DropTarget {
  statusId: string;
  index: number;
}

/** ドロップ先（カードの上ならその位置、列の空いた所なら列の末尾） */
function locate(columns: readonly Column[], id: UniqueIdentifier): DropTarget | null {
  const key = String(id);
  if (key.startsWith(COLUMN_PREFIX)) {
    const statusId = key.slice(COLUMN_PREFIX.length);
    const column = columns.find((c) => c.status.id === statusId);
    return column ? { statusId, index: column.tasks.length } : null;
  }
  for (const column of columns) {
    const index = column.tasks.findIndex((t) => t.id === key);
    if (index !== -1) return { statusId: column.status.id, index };
  }
  return null;
}

/**
 * 「完了にする」の受け皿は、ポインタが実際に上にあるときだけ選ぶ（近くの列の端と取り違えないように）。
 * それ以外は、これまでどおり列とカードのいちばん近い角で決める
 */
const detectWithDoneZone: CollisionDetection = (args) => {
  const zone = pointerWithin({
    ...args,
    droppableContainers: args.droppableContainers.filter((c) => c.id === DONE_ZONE_ID),
  });
  if (zone.length > 0) return zone;
  return closestCorners({
    ...args,
    droppableContainers: args.droppableContainers.filter((c) => c.id !== DONE_ZONE_ID),
  });
};

/** ボードの上の「完了にする」の受け皿。カードを入れると完了になり、この画面から消えて「完了」へ移る */
function DoneZone({ dragging }: { dragging: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: DONE_ZONE_ID });
  return (
    <div
      ref={setNodeRef}
      role="region"
      aria-label="完了にする"
      className={cx(
        'mb-3 flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 text-sm transition-colors',
        isOver
          ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
          : dragging
            ? 'border-emerald-700/60 text-ink'
            : 'border-line text-ink-muted',
      )}
    >
      <CheckCircle aria-hidden="true" className="size-4 shrink-0" />
      <span>ここにカードを入れると完了</span>
      <span aria-hidden="true">・</span>
      <Link to="/done" className="underline underline-offset-2 hover:text-ink">
        完了したタスクを見る
      </Link>
    </div>
  );
}

function BoardColumnView({
  column,
  tags,
  statuses,
  now,
  subtasksOf,
  onOpen,
}: {
  column: Column;
  tags: readonly Tag[];
  statuses: readonly StatusDef[];
  now: Date;
  subtasksOf: ReadonlyMap<string, readonly Task[]>;
  onOpen: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `${COLUMN_PREFIX}${column.status.id}`,
    data: { type: 'column' },
  });
  const { status, tasks } = column;
  // 列の中をスクロールして、先頭のカードが見えなくなったら「先頭へ」を出す
  const listRef = useRef<HTMLUListElement | null>(null);
  const [scrolled, setScrolled] = useState(false);

  function backToTop() {
    const list = listRef.current;
    if (!list) return;
    // ボタンは消えるので、フォーカスは先頭のカードへ移す
    list.querySelector<HTMLElement>('[role="button"], button')?.focus({ preventScroll: true });
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }

  return (
    <section
      aria-label={`${status.name}（${String(tasks.length)}件）`}
      // PC では画面の下まで（--board-top はボードの上端）、それより狭い画面では画面の 7 割までの高さにして、
      // カードが多いときは列の中でスクロールする
      className="relative flex max-h-[70dvh] min-w-0 flex-col rounded-xl bg-paper-sunken/70 p-2 lg:h-[calc(100dvh-var(--board-top,0px)-1rem)] lg:max-h-none lg:min-h-80"
    >
      <header className="flex items-center gap-2 px-1.5 pt-1 pb-2.5">
        <ColorBadge color={status.color}>{status.name}</ColorBadge>
        <span className="text-xs text-ink-muted tabular-nums">{tasks.length}</span>
      </header>
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <ul
          ref={(node) => {
            setNodeRef(node);
            listRef.current = node;
          }}
          aria-label={status.name}
          onScroll={(event) => {
            setScrolled(event.currentTarget.scrollTop > 0);
          }}
          className={cx(
            'flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain rounded-lg p-1 transition-colors',
            isOver && 'bg-ai-soft/70',
          )}
        >
          {tasks.map((task) => (
            <BoardCard
              key={task.id}
              task={task}
              statuses={statuses}
              tags={tags}
              now={now}
              subtasks={subtasksOf.get(task.id) ?? NO_SUBTASKS}
              onOpen={onOpen}
            />
          ))}
          {tasks.length === 0 && (
            <li className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-line px-3 py-6 text-xs text-ink-muted">
              ここにカードを移動できます
            </li>
          )}
        </ul>
      </SortableContext>
      {scrolled && (
        <button
          type="button"
          onClick={backToTop}
          aria-label={`「${status.name}」の先頭へ戻る`}
          title="先頭へ戻る"
          className="absolute top-12 left-1/2 z-10 flex size-9 -translate-x-1/2 items-center justify-center rounded-full border border-line bg-paper-raised text-ink shadow-md hover:bg-paper-sunken"
        >
          <ArrowUp aria-hidden="true" className="size-4" />
        </button>
      )}
    </section>
  );
}

/** ステータスごとの列にカードを並べるボード。ドラッグで別の列や順番へ動かせる */
export function TaskBoardView({
  tasks,
  statuses,
  tags,
  label,
  sorted = false,
  doneZone = false,
}: TaskBoardViewProps) {
  const repositories = useRepositories();
  const now = useNow();
  const { openTask } = useTaskPanel();
  const [activeId, setActiveId] = useState<string | null>(null);
  // 保存が終わるまで、動かした結果を先に画面へ反映する（元の位置に一瞬戻らないように）。
  // 新しいデータが届くと tasks が変わるので、自動的に使われなくなる。
  const [pending, setPending] = useState<{
    base: readonly Task[];
    id: string;
    move: NonNullable<CardMoveResult>;
  } | null>(null);

  const shownTasks = useMemo(
    () =>
      pending?.base === tasks
        ? tasks.map((t) => (t.id === pending.id ? { ...t, ...pending.move } : t))
        : tasks,
    [tasks, pending],
  );
  // サブタスクは別のカードにせず、親のカードの中にまとめる（親がこのボードにないときだけ、カードとして出す）
  const { cards, subtasksOf } = useMemo(() => {
    const shownIds = new Set(shownTasks.map((t) => t.id));
    const children = new Map<string, Task[]>();
    const top: Task[] = [];
    for (const task of shownTasks) {
      if (task.parentId !== null && shownIds.has(task.parentId)) {
        const list = children.get(task.parentId) ?? [];
        list.push(task);
        children.set(task.parentId, list);
      } else {
        top.push(task);
      }
    }
    for (const [id, list] of children) children.set(id, sortByOrder(list));
    return { cards: top, subtasksOf: children };
  }, [shownTasks]);
  const columns = useMemo(
    () =>
      groupTasksByStatus(
        cards,
        doneZone ? statuses.filter((status) => status.category !== 'done') : statuses,
        sorted,
      ),
    [cards, statuses, sorted, doneZone],
  );

  const sensors = useSensors(
    // マウスは少し動かしてからドラッグを始める（クリックと区別するため）
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // 指は長押しで持ち上げる（ふつうに触って動かしたときは画面をスクロールできるように）
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    // Enter は詳細を開くのに使うので、持ち上げと置くのは Space だけにする
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  );

  const titleOf = (id: UniqueIdentifier) => {
    const task = tasks.find((t) => t.id === String(id));
    return task === undefined || task.title === '' ? '無題' : task.title;
  };
  const placeOf = (id: UniqueIdentifier) => {
    if (id === DONE_ZONE_ID) return '「完了にする」';
    const target = locate(columns, id);
    const column = columns.find((c) => c.status.id === target?.statusId);
    if (!target || !column) return '';
    return `「${column.status.name}」の ${String(target.index + 1)} 番目`;
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) => `「${titleOf(active.id)}」を持ち上げました。`,
    onDragOver: ({ active, over }) =>
      over ? `「${titleOf(active.id)}」を${placeOf(over.id)}へ動かしています。` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `「${titleOf(active.id)}」を${placeOf(over.id)}に置きました。`
        : `「${titleOf(active.id)}」を元の場所に戻しました。`,
    onDragCancel: ({ active }) =>
      `移動を取り消し、「${titleOf(active.id)}」を元の場所に戻しました。`,
  };

  function handleDragStart({ active }: DragStartEvent) {
    setActiveId(String(active.id));
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    if (!over) return;
    if (over.id === DONE_ZONE_ID) {
      const task = tasks.find((t) => t.id === String(active.id));
      if (task) setTaskDone(repositories, task, statuses, true);
      return;
    }
    const target = locate(columns, over.id);
    if (!target) return;
    const id = String(active.id);
    const move = planCardMove(columns, id, target.statusId, target.index, !sorted);
    if (!move) return;
    setPending({ base: tasks, id, move });
    saveTaskPatch(repositories, id, move, '移動できませんでした。もう一度お試しください');
  }

  const activeTask = activeId === null ? undefined : shownTasks.find((t) => t.id === activeId);

  // 列の高さを画面の下までにするため、ボードの上端の位置を CSS 変数に入れる。
  // 上の欄（未分類・完了にする など）の開閉で位置が変わるので、ページの大きさが変わるたびに測り直す
  const gridRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const measure = () => {
      const top = grid.getBoundingClientRect().top + window.scrollY;
      grid.style.setProperty('--board-top', `${String(Math.round(top))}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={doneZone ? detectWithDoneZone : closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        setActiveId(null);
      }}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            'Enter キーで詳細を開きます。Space キーでカードを持ち上げ、矢印キーで動かし、もう一度 Space キーで置きます。Esc キーで取り消します。',
        },
      }}
    >
      {doneZone && <DoneZone dragging={activeId !== null} />}
      {/* 横にスクロールしなくても全部の列が見えるよう、画面幅に合わせて並べる。
          スマホは縦に積み、タブレットは 2 列、PC はステータスの数だけ横に並べる */}
      <div
        ref={gridRef}
        role="region"
        aria-label={label}
        style={{ '--board-columns': String(columns.length) } as CSSProperties}
        className="grid grid-cols-1 items-start gap-3 pb-4 sm:grid-cols-2 lg:grid-cols-[repeat(var(--board-columns),minmax(0,1fr))]"
      >
        {columns.map((column) => (
          <BoardColumnView
            key={column.status.id}
            column={column}
            tags={tags}
            statuses={statuses}
            now={now}
            subtasksOf={subtasksOf}
            onOpen={openTask}
          />
        ))}
      </div>
      <DragOverlay>
        {activeTask ? (
          <CardOverlay task={activeTask} statuses={statuses} tags={tags} now={now} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
