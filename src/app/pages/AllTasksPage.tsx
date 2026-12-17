import { PageHeader } from '../../components/PageHeader';
import { AddTaskButton } from '../../features/tasks/AddTaskButton';
import { UntriagedSection } from '../../features/triage/UntriagedSection';
import { TaskCollection } from '../../features/views/TaskCollection';
import { DoneTaskList } from '../../features/views/board/DoneTaskList';
import { ViewToolbar } from '../../features/views/ViewToolbar';
import type { ViewSettings } from '../../features/views/viewSettings';
import { useDisplayPrefs } from '../../state/displayPrefs';
import { PageContainer } from './PageContainer';

const LABEL = 'すべてのタスク';

export function AllTasksPage() {
  const prefs = useDisplayPrefs();

  const settings: ViewSettings = {
    layout: prefs.layout ?? 'board',
    query: prefs.query,
  };

  function update(next: ViewSettings) {
    if (next.layout !== settings.layout) prefs.setLayout(next.layout);
    if (next.query !== settings.query) prefs.setQuery(next.query);
  }

  return (
    <PageContainer fill>
      <PageHeader title={LABEL} actions={<AddTaskButton round />} />
      <UntriagedSection />
      <ViewToolbar settings={settings} onChange={update} />
      {settings.layout === 'board' ? (
        // ボードは上 3 分の 2 に固定し、下 3 分の 1 に完了したタスクの簡単な一覧を出す（2026-12-17 の依頼）
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="flex min-h-0 flex-[2] flex-col">
            <TaskCollection settings={settings} label={LABEL} hideDone />
          </div>
          <div className="flex min-h-40 flex-1 flex-col pb-1">
            <DoneTaskList />
          </div>
        </div>
      ) : (
        <TaskCollection settings={settings} label={LABEL} hideDone />
      )}
    </PageContainer>
  );
}
