import {
  CheckCircleIcon as CheckCircle,
  ConfettiIcon as PartyPopper,
} from '../../components/icons';
import type { ReactNode } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/ui/States';
import { EMPTY_QUERY } from '../../domain/query';
import { SMART_VIEW_LABELS, SMART_VIEW_SELECTORS, type SmartViewId } from '../../domain/smartViews';
import { AddTaskButton } from '../../features/tasks/AddTaskButton';
import { TaskCollection } from '../../features/views/TaskCollection';
import { ColumnsMenu } from '../../features/views/ViewControls';
import type { ViewSettings } from '../../features/views/viewSettings';
import { useDisplayPrefs } from '../../state/displayPrefs';
import { PageContainer } from './PageContainer';

const DESCRIPTIONS: Record<SmartViewId, string> = {
  open: 'まだ完了していないタスク',
  overdue: '期日を過ぎた、まだ終わっていないタスク',
  done: '完了したタスク（最近完了したものから）',
};

const EMPTY: Record<SmartViewId, { icon: ReactNode; title: string; description: string }> = {
  open: {
    icon: <PartyPopper />,
    title: '未完了のタスクはありません',
    description: 'すべて片付いています。',
  },
  overdue: {
    icon: <PartyPopper />,
    title: '期限切れのタスクはありません',
    description: 'すべて期日までに片付いています。',
  },
  done: {
    icon: <CheckCircle />,
    title: '完了したタスクはまだありません',
    description: 'タスクを完了にすると、ここに並びます。',
  },
};

/** 「期限切れ」などのスマートビュー。表示形式と列は「すべてのタスク」と共通 */
export function SmartViewPage({ view }: { view: SmartViewId }) {
  const prefs = useDisplayPrefs();
  const label = SMART_VIEW_LABELS[view];
  const empty = EMPTY[view];

  const settings: ViewSettings = {
    layout: prefs.layout ?? 'table',
    visibleColumns: prefs.visibleColumns,
    query: EMPTY_QUERY,
  };

  return (
    <PageContainer>
      <PageHeader title={label} description={DESCRIPTIONS[view]} actions={<AddTaskButton />} />
      {settings.layout === 'table' && (
        <div
          role="group"
          aria-label="表示の設定"
          className="mb-3 flex flex-wrap items-center gap-2"
        >
          <ColumnsMenu value={settings.visibleColumns} onChange={prefs.setVisibleColumns} />
        </div>
      )}
      <TaskCollection
        settings={settings}
        label={label}
        select={SMART_VIEW_SELECTORS[view]}
        emptyState={
          <EmptyState icon={empty.icon} title={empty.title} description={empty.description} />
        }
      />
    </PageContainer>
  );
}
