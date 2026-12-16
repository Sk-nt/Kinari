import { CalendarBlankIcon as Calendar } from '../../components/icons';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/ui/States';
import { PageContainer } from './PageContainer';

/** カレンダー（予定を作って日・週・月で見る機能は、これから作る） */
export function CalendarPage() {
  return (
    <PageContainer>
      <PageHeader title="カレンダー" />
      <EmptyState
        icon={<Calendar />}
        title="カレンダーは準備中です"
        description="予定を作って、日・週・月で見られるようにする予定です。期限のあるタスクは、タスクの「カレンダー」表示で見られます。"
      />
    </PageContainer>
  );
}
