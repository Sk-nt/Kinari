import * as Popover from '@radix-ui/react-popover';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  CalendarBlankIcon as Calendar,
  CheckSquareIcon as CheckSquare,
  GearSixIcon as Gear,
  KeyboardIcon as Keyboard,
  ListIcon as Menu,
  NotebookIcon as Notebook,
} from '../../components/icons';
import { cx } from '../../lib/cx';
import { openShortcuts } from '../shortcuts/openShortcuts';
import type { AppArea } from './area';
import { LogoMark } from './LogoMark';
import type { SidebarProps } from './SidebarLink';

const AREAS: readonly { area: AppArea; to: string; label: string; icon: ReactNode }[] = [
  { area: 'tasks', to: '/', label: 'タスク', icon: <CheckSquare /> },
  { area: 'notes', to: '/notes', label: 'ノート', icon: <Notebook /> },
  { area: 'calendar', to: '/calendar', label: 'カレンダー', icon: <Calendar /> },
];

const RAIL_BUTTON_CLASS =
  'inline-flex size-10 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-paper hover:text-ink [&_svg]:size-6';

const MENU_ITEM_CLASS =
  'flex min-h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm text-ink hover:bg-paper-sunken [&_svg]:size-4 [&_svg]:shrink-0';

/**
 * サイドバーの左端の細い列。上にロゴ、アイコンで「タスク」「ノート」「カレンダー」を切り替え、
 * いちばん下の ≡ で、ショートカット・設定のメニューを出す。
 * アイコンを押してもスマホのメニュー（ドロワー）は閉じない（右の一覧から選ぶため）
 */
export function ActivityRail({ area, onNavigate }: SidebarProps & { area: AppArea }) {
  const navigate = useNavigate();
  return (
    <div className="flex w-16 shrink-0 flex-col items-center gap-1 border-r border-line py-4">
      <span className="mb-4">
        <LogoMark />
        <span className="sr-only">Ledger</span>
      </span>
      <ul className="flex flex-col items-center gap-2">
        {AREAS.map((item) => (
          <li key={item.area}>
            <Link
              to={item.to}
              aria-label={item.label}
              title={item.label}
              aria-current={item.area === area ? 'true' : undefined}
              className={cx(
                RAIL_BUTTON_CLASS,
                item.area === area && 'bg-paper text-ink ring-1 ring-line',
              )}
            >
              <span aria-hidden="true">{item.icon}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Popover.Root>
        <Popover.Trigger asChild>
          <button
            type="button"
            aria-label="その他のメニュー"
            title="その他のメニュー"
            className={cx(RAIL_BUTTON_CLASS, 'mt-auto')}
          >
            <Menu aria-hidden="true" />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            aria-label="その他のメニュー"
            side="right"
            align="end"
            sideOffset={8}
            collisionPadding={8}
            className="z-50 w-60 rounded-xl bg-paper-raised p-1.5 shadow-xl ring-1 ring-line focus:outline-none"
          >
            <ul className="space-y-0.5">
              <li>
                <Popover.Close asChild>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate?.();
                      openShortcuts(navigate);
                    }}
                    className={MENU_ITEM_CLASS}
                  >
                    <Keyboard aria-hidden="true" />
                    <span className="flex-1">キーボードショートカット</span>
                    <kbd className="font-sans text-xs text-ink-muted">?</kbd>
                  </button>
                </Popover.Close>
              </li>
              <li className="border-t border-line pt-0.5">
                <Popover.Close asChild>
                  <Link to="/settings" onClick={onNavigate} className={MENU_ITEM_CLASS}>
                    <Gear aria-hidden="true" />
                    設定
                  </Link>
                </Popover.Close>
              </li>
            </ul>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
