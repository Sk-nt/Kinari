import * as ContextMenu from '@radix-ui/react-context-menu';
import {
  CheckCircleIcon as CheckCircle,
  CircleIcon as Circle,
  WarningOctagonIcon as AlertCircle,
  ListChecksIcon as ListTodo,
  PlusIcon as Plus,
  GearSixIcon as Settings,
  TrashIcon as Trash2,
} from '../../components/icons';
import { useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { activeProjects, countOpenTasksByProject, nextProjectColor } from '../../domain/projects';
import { inboxTasks } from '../../domain/triage';
import type { Project } from '../../domain/types';
import { COLOR_STYLES } from '../../lib/colors';
import { cx } from '../../lib/cx';
import { SMART_VIEW_LABELS, countSmartView, type SmartViewId } from '../../domain/smartViews';
import { useNow } from '../../state/clock';
import { useProjects, useStatuses, useTasks } from '../../state/liveData';
import { useRepositories } from '../../state/repositoriesContext';
import { showToast } from '../../state/toastStore';
import { ProjectDialog } from '../projects/ProjectDialog';
import { openQuickAdd } from '../../state/quickAddStore';
import { NoteLinks } from '../notes/NoteSidebar';
import { SidebarLink, type SidebarProps } from './SidebarLink';

/** サイドバーに出すスマートビュー（「今日」「今週」はカレンダーの 1 日・週で見る） */
const SIDEBAR_SMART_VIEWS: readonly SmartViewId[] = ['open', 'done', 'overdue'];

const SMART_VIEW_ICONS: Partial<Record<SmartViewId, ReactNode>> = {
  open: <Circle />,
  overdue: <AlertCircle />,
  done: <CheckCircle />,
};

/** すべてのタスク。まだ仕分けていない（優先度を決めずに追加した）件数を添える */
function AllTasksLink({ onNavigate }: SidebarProps) {
  const tasks = useTasks();
  const statuses = useStatuses();
  const count =
    tasks.status === 'ready' && statuses.status === 'ready'
      ? inboxTasks(tasks.data, statuses.data).length
      : undefined;
  return (
    <li>
      <SidebarLink
        to="/"
        end
        icon={<ListTodo />}
        onNavigate={onNavigate}
        count={count}
        countLabel="未分類"
      >
        すべてのタスク
      </SidebarLink>
    </li>
  );
}

/** 「未完了」「完了」「期限切れ」。未完了・期限切れには件数を添える（完了は増える一方なので数えない） */
function SmartViewLinks({ onNavigate }: SidebarProps) {
  const tasks = useTasks();
  const statuses = useStatuses();
  const now = useNow();
  const counts = useMemo(() => {
    if (tasks.status !== 'ready' || statuses.status !== 'ready') return null;
    const ctx = { statuses: statuses.data, tags: [], projects: [], now };
    return new Map(SIDEBAR_SMART_VIEWS.map((id) => [id, countSmartView(id, tasks.data, ctx)]));
  }, [tasks, statuses, now]);

  return (
    <>
      {SIDEBAR_SMART_VIEWS.map((id) => (
        <li key={id}>
          <SidebarLink
            to={`/${id}`}
            icon={SMART_VIEW_ICONS[id]}
            onNavigate={onNavigate}
            count={id === 'done' ? undefined : counts?.get(id)}
            // 期限切れの件数だけ赤で出す
            alert={id === 'overdue'}
            countLabel={id === 'open' ? '' : undefined}
          >
            {SMART_VIEW_LABELS[id]}
          </SidebarLink>
        </li>
      ))}
    </>
  );
}

/** サイドバーに出すプロジェクトの印：絵文字があれば絵文字、なければ色の丸 */
function ProjectMark({ project }: { project: Project }) {
  if (project.icon !== '') return <span className="text-sm leading-none">{project.icon}</span>;
  return (
    <span className="flex size-4 items-center justify-center">
      <span className={cx('size-2.5 rounded-full', COLOR_STYLES[project.color].dot)} />
    </span>
  );
}

/** プロジェクトの一覧（アーカイブしたものは設定画面から） */
function ProjectLinks({ onNavigate }: SidebarProps) {
  const projects = useProjects();
  const tasks = useTasks();
  const statuses = useStatuses();
  const repositories = useRepositories();
  const navigate = useNavigate();
  const location = useLocation();
  const [creating, setCreating] = useState(false);
  // 右クリックメニューから削除しようとしているプロジェクト
  const [deleting, setDeleting] = useState<Project | null>(null);
  const deletingTaskCount =
    deleting !== null && tasks.status === 'ready'
      ? tasks.data.filter((task) => task.projectId === deleting.id && task.deletedAt === null)
          .length
      : 0;

  const counts = useMemo(
    () =>
      tasks.status === 'ready' && statuses.status === 'ready'
        ? countOpenTasksByProject(tasks.data, statuses.data)
        : new Map<string, number>(),
    [tasks, statuses],
  );
  const all = projects.status === 'ready' ? projects.data : [];
  const list = activeProjects(all);

  return (
    <section aria-labelledby="sidebar-projects-heading">
      <div className="mb-1.5 flex items-center justify-between pr-1 pl-2.5">
        <h3
          id="sidebar-projects-heading"
          className="text-xs font-medium tracking-wider text-ink-muted"
        >
          プロジェクト
        </h3>
        <button
          type="button"
          aria-label="プロジェクトを追加"
          onClick={() => {
            setCreating(true);
          }}
          className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-paper hover:text-ink"
        >
          <Plus aria-hidden="true" className="size-4" />
        </button>
      </div>
      {projects.status === 'error' ? (
        <p className="px-2.5 py-1.5 text-xs text-red-800">プロジェクトを読み込めませんでした</p>
      ) : list.length === 0 ? (
        <p className="px-2.5 py-1.5 text-xs leading-relaxed text-ink-muted">
          {projects.status === 'loading' ? '読み込み中…' : 'プロジェクトはまだありません'}
        </p>
      ) : (
        <ul className="space-y-0.5">
          {list.map((project) => (
            <ContextMenu.Root key={project.id}>
              {/* 右クリック（キーボードでは Shift＋F10）で、プロジェクトの操作を出す */}
              <ContextMenu.Trigger asChild>
                <li>
                  <SidebarLink
                    to={`/projects/${project.id}`}
                    icon={<ProjectMark project={project} />}
                    onNavigate={onNavigate}
                    count={counts.get(project.id) ?? 0}
                  >
                    {project.name}
                  </SidebarLink>
                </li>
              </ContextMenu.Trigger>
              <ContextMenu.Portal>
                <ContextMenu.Content
                  aria-label={`プロジェクト「${project.name}」の操作`}
                  collisionPadding={8}
                  className="z-40 min-w-44 rounded-lg bg-paper-raised p-1 shadow-xl ring-1 ring-line"
                >
                  <ContextMenu.Item
                    onSelect={() => {
                      setDeleting(project);
                    }}
                    className="flex min-h-8 cursor-pointer items-center gap-2 rounded px-2 text-sm text-red-700 outline-none select-none data-[highlighted]:bg-paper-sunken"
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                    削除
                  </ContextMenu.Item>
                </ContextMenu.Content>
              </ContextMenu.Portal>
            </ContextMenu.Root>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={`プロジェクト「${deleting?.name ?? ''}」を削除`}
        description={
          deletingTaskCount > 0
            ? `${String(deletingTaskCount)} 件のタスクは残り、プロジェクトの指定だけが外れます。この操作は元に戻せません。`
            : 'このプロジェクトのタスクはありません。この操作は元に戻せません。'
        }
        confirmLabel="削除する"
        danger
        onConfirm={async () => {
          if (deleting === null) return;
          const target = deleting;
          await repositories.projects.remove(target.id);
          setDeleting(null);
          showToast({ message: `プロジェクト「${target.name}」を削除しました` });
          // 開いていたプロジェクトを消したら「すべてのタスク」へ
          if (location.pathname === `/projects/${target.id}`) void navigate('/');
        }}
      />
      <ProjectDialog
        open={creating}
        onOpenChange={setCreating}
        title="プロジェクトを追加"
        initial={{ name: '', icon: '', color: nextProjectColor(all) }}
        submitLabel="追加する"
        onSubmit={async (input) => {
          const project = await repositories.projects.create(input);
          setCreating(false);
          showToast({ message: `プロジェクト「${project.name}」を追加しました` });
          onNavigate?.();
          void navigate(`/projects/${project.id}`);
        }}
      />
    </section>
  );
}

/** ロゴのマーク：濃紺の角丸の四角に、2 本の線の白いチェック（アプリのアイコンと同じ形） */
export function LogoMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 50 50" className="size-7 shrink-0">
      <rect width="50" height="50" rx="10" fill="#101828" />
      <g stroke="#fff" strokeWidth="3.6" strokeLinecap="round" fill="none">
        <path d="M12.5 25 19 33.5" />
        <path d="M26 29.5 36.5 16" />
      </g>
    </svg>
  );
}

/** 「Tasks」「Notes」の見出し */
const SECTION_HEADING_CLASS = 'px-2.5 text-sm font-semibold text-ink';

/** サイドバーの中身（パソコンでは常に表示、スマホではドロワーの中に表示） */
export function Sidebar({ onNavigate }: SidebarProps) {
  return (
    <div className="flex h-full flex-col gap-6 px-3 py-5">
      <p className="flex items-center gap-2.5 px-2.5 text-lg font-semibold text-ink">
        <LogoMark />
        TaskFlow
      </p>

      <nav aria-label="メインメニュー" className="flex flex-1 flex-col gap-6 overflow-y-auto">
        <section aria-labelledby="sidebar-tasks-heading" className="space-y-4">
          <div className="flex items-center justify-between pr-1">
            <h2 id="sidebar-tasks-heading" className={SECTION_HEADING_CLASS}>
              Tasks
            </h2>
            <button
              type="button"
              aria-label="新しいタスク"
              title="新しいタスク（Q）"
              onClick={() => {
                onNavigate?.();
                openQuickAdd();
              }}
              className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted hover:bg-paper hover:text-ink"
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
          </div>
          <ul className="space-y-0.5">
            <AllTasksLink onNavigate={onNavigate} />
            <SmartViewLinks onNavigate={onNavigate} />
          </ul>
          <ProjectLinks onNavigate={onNavigate} />
        </section>

        <NoteLinks onNavigate={onNavigate} headingClassName={SECTION_HEADING_CLASS} />
      </nav>

      <ul className="space-y-0.5 border-t border-line pt-4">
        <li>
          <SidebarLink to="/settings" icon={<Settings />} onNavigate={onNavigate}>
            設定
          </SidebarLink>
        </li>
      </ul>
    </div>
  );
}
