import {
  ConfettiIcon as PartyPopper,
  FunnelIcon as ListFilter,
  ListChecksIcon as ListTodo,
} from '../../components/icons';
import { lazy, Suspense, useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { withoutDoneTasks } from '../../domain/completion';
import { cx } from '../../lib/cx';
import { tasksInProject } from '../../domain/projects';
import { applyQuery, type QueryContext, type QueryResult } from '../../domain/query';
import type { Task } from '../../domain/types';
import { useNow } from '../../state/clock';
import { DESKTOP_QUERY, useMediaQuery } from '../../state/media';
import { useProjects, useStatuses, useTags, useTasks } from '../../state/liveData';
import { AddTaskButton } from '../tasks/AddTaskButton';
import { TaskListView } from './list/TaskListView';
import { TaskTableView } from './table/TaskTableView';
import type { ViewSettings } from './viewSettings';

// ボード・カレンダー・タイムラインはドラッグの仕組みごと大きいので、選んだときに読み込む
const TaskBoardView = lazy(() =>
  import('./board/TaskBoardView').then((m) => ({ default: m.TaskBoardView })),
);
const TaskCardGrid = lazy(() =>
  import('./board/TaskCardGrid').then((m) => ({ default: m.TaskCardGrid })),
);
const TaskCalendarView = lazy(() =>
  import('./calendar/TaskCalendarView').then((m) => ({ default: m.TaskCalendarView })),
);
const TaskTimelineView = lazy(() =>
  import('./timeline/TaskTimelineView').then((m) => ({ default: m.TaskTimelineView })),
);

interface TaskCollectionProps {
  settings: ViewSettings;
  label: string;
  /**
   * 表示するタスクと見出しを決める（スマートビューなど）。省略すると settings.query を使う。
   * 描画のたびに作り直さないよう、モジュールの関数など同じものを渡すこと
   */
  select?: (tasks: readonly Task[], ctx: QueryContext) => QueryResult;
  /** 表示するタスクがないときの表示 */
  emptyState?: ReactNode;
  /** このプロジェクトのタスクだけを表示する（null・省略ならすべて） */
  projectId?: string | null;
  /**
   * 完了したタスクを出さない（「すべてのタスク」とプロジェクト。完了は「完了」の画面で見る）。
   * ボードでは完了の列の代わりに、上に「完了にする」の受け皿を出す
   */
  hideDone?: boolean;
  /** ボードを選んでいるとき、ステータスの列に分けずにカードを並べる（「完了」の画面） */
  boardAsCards?: boolean;
}

/**
 * タスクを読み込み、ビューの設定（絞り込み・並び替え・グループ・表示形式）に従って表示する。
 * 画面の残りの高さを使い、タスクが多いときはこの中だけをスクロールする（画面の大枠は動かさない）。
 * ボードは列ごとにスクロールするので、ここではスクロールしない（狭い画面で列を縦に積むときを除く）
 */
export function TaskCollection(props: TaskCollectionProps) {
  const board = props.settings.layout === 'board' && props.boardAsCards !== true;
  return (
    <div
      className={cx(
        // 表は画面の端まで広げる（負の余白）ので、この枠も同じだけ広げて切れないようにする
        '-mx-5 flex min-h-64 flex-1 flex-col px-5 pb-1 sm:-mx-8 sm:px-8',
        board ? 'overflow-y-auto lg:overflow-hidden' : 'overflow-auto',
      )}
    >
      <CollectionBody {...props} />
    </div>
  );
}

function CollectionBody({
  settings,
  label,
  select,
  emptyState,
  projectId = null,
  hideDone = false,
  boardAsCards = false,
}: TaskCollectionProps) {
  const tasks = useTasks();
  const statuses = useStatuses();
  const tags = useTags();
  const projects = useProjects();
  const now = useNow();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);

  const ready =
    tasks.status === 'ready' &&
    statuses.status === 'ready' &&
    tags.status === 'ready' &&
    projects.status === 'ready';

  // データ・条件・時刻が変わったときだけ計算し直す
  const result = useMemo(() => {
    if (
      tasks.status !== 'ready' ||
      statuses.status !== 'ready' ||
      tags.status !== 'ready' ||
      projects.status !== 'ready'
    ) {
      return null;
    }
    const ctx = { statuses: statuses.data, tags: tags.data, projects: projects.data, now };
    const inProject = tasksInProject(tasks.data, projectId);
    const scoped = hideDone ? withoutDoneTasks(inProject, statuses.data) : inProject;
    const shown = select ? select(scoped, ctx) : applyQuery(scoped, settings.query, ctx);
    return { ...shown, total: inProject.length, open: scoped.length };
  }, [tasks, statuses, tags, projects, settings.query, now, select, projectId, hideDone]);

  if ([tasks, statuses, tags, projects].some((s) => s.status === 'error')) {
    return (
      <ErrorState
        title="タスクを読み込めませんでした"
        description="ページを再読み込みしてください。直らない場合は、ブラウザの保存領域が使えない状態かもしれません。"
      />
    );
  }
  if (!ready || result === null) return <LoadingState />;

  // カレンダーは、タスクがなくても日付を押して追加できるよう、そのまま表示する
  if (settings.layout === 'calendar') {
    return (
      <Suspense fallback={<LoadingState />}>
        <TaskCalendarView tasks={result.tasks} statuses={statuses.data} label={label} />
      </Suspense>
    );
  }

  // タイムラインも、プロジェクトの行へドラッグできるよう、タスクがなくても表示する
  if (settings.layout === 'timeline') {
    return (
      <Suspense fallback={<LoadingState />}>
        <TaskTimelineView
          tasks={result.tasks}
          statuses={statuses.data}
          projects={projects.data}
          label={label}
          projectId={projectId}
        />
      </Suspense>
    );
  }

  if (result.total === 0 && !emptyState) {
    return (
      <EmptyState
        icon={<ListTodo />}
        title={
          projectId === null ? 'タスクはまだありません' : 'このプロジェクトのタスクはまだありません'
        }
        description="「新しいタスク」ボタンか、Q キーで追加できます。"
        action={<AddTaskButton />}
      />
    );
  }
  if (result.open === 0 && hideDone) {
    return (
      <EmptyState
        icon={<PartyPopper />}
        title="未完了のタスクはありません"
        description="完了したタスクは「完了」で見られます。"
        action={<Link to="/done">完了したタスクを見る</Link>}
      />
    );
  }
  if (result.tasks.length === 0) {
    if (emptyState) return emptyState;
    return (
      <EmptyState
        icon={<ListFilter />}
        title="条件に合うタスクはありません"
        description="フィルターの条件を変えるか、外してみてください。"
      />
    );
  }

  switch (settings.layout) {
    case 'table':
      // スマホの幅では表が収まらないので、同じ「リスト」を 1 行ずつの形で表示する
      if (!isDesktop) {
        return (
          <TaskListView
            tasks={result.tasks}
            allTasks={tasks.data}
            groups={result.groups}
            statuses={statuses.data}
            label={label}
          />
        );
      }
      return (
        <TaskTableView
          tasks={result.tasks}
          allTasks={tasks.data}
          groups={result.groups}
          statuses={statuses.data}
          tags={tags.data}
          visibleColumns={settings.visibleColumns}
          label={label}
        />
      );
    case 'board':
      if (boardAsCards) {
        return (
          <Suspense fallback={<LoadingState />}>
            <TaskCardGrid
              tasks={result.tasks}
              statuses={statuses.data}
              tags={tags.data}
              label={label}
            />
          </Suspense>
        );
      }
      return (
        <Suspense fallback={<LoadingState />}>
          <TaskBoardView
            tasks={result.tasks}
            statuses={statuses.data}
            tags={tags.data}
            label={label}
            sorted={select !== undefined || settings.query.sorts.length > 0}
            doneZone={hideDone}
          />
        </Suspense>
      );
  }
}
