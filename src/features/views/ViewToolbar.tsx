import type { ReactNode } from 'react';
import { useProjects, useStatuses, useTags } from '../../state/liveData';
import { FilterBar, SortBar } from './query/QueryBars';
import type { ViewSettings } from './viewSettings';

/** フィルターの行と、その下の並び替えの行（表示形式のタブは画面上部） */
export function ViewToolbar({
  settings,
  onChange,
  children,
}: {
  settings: ViewSettings;
  onChange: (settings: ViewSettings) => void;
  /** 右側に置く操作 */
  children?: ReactNode;
}) {
  const statuses = useStatuses();
  const tags = useTags();
  const projects = useProjects();
  const { query } = settings;

  return (
    <div role="group" aria-label="表示の設定" className="mb-3 space-y-2">
      <FilterBar
        filters={query.filters}
        statuses={statuses.status === 'ready' ? statuses.data : []}
        tags={tags.status === 'ready' ? tags.data : []}
        projects={projects.status === 'ready' ? projects.data : []}
        onChange={(filters) => {
          onChange({ ...settings, query: { ...query, filters } });
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <SortBar
          sorts={query.sorts}
          onChange={(sorts) => {
            onChange({ ...settings, query: { ...query, sorts } });
          }}
        />
        {children && <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </div>
  );
}
