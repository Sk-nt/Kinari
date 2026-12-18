import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import {
  BellIcon as Bell,
  CalendarCheckIcon as CalendarCheck,
  CardsIcon as Columns,
  DownloadSimpleIcon as Download,
  FolderSimpleIcon as Folder,
  FunctionIcon,
  SunIcon as Sun,
  TagIcon,
  TrashIcon as Trash,
  UserRoundIcon as UserRound,
} from '../../components/icons';
import { SETTINGS_SECTIONS, type SettingsSectionId } from '../settings/sections';
import { SidebarLink, type SidebarProps } from './SidebarLink';

const ICONS: Record<SettingsSectionId, ReactNode> = {
  account: <UserRound />,
  theme: <Sun />,
  notifications: <Bell />,
  statuses: <Columns />,
  tags: <TagIcon />,
  projects: <Folder />,
  workdays: <CalendarCheck />,
  formulas: <FunctionIcon />,
  backup: <Download />,
  trash: <Trash />,
};

/** 設定のサイドパネル：区分を並べ、押すとその区分だけを開く */
export function SettingsLinks({
  onNavigate,
  headingClassName,
}: SidebarProps & { headingClassName: string }) {
  const bare = useLocation().pathname === '/settings';
  return (
    <section aria-labelledby="sidebar-settings-heading" className="space-y-4">
      {/* ほかの種類と高さをそろえるため、見出しの行は「＋」のボタンと同じ高さにする */}
      <div className="flex min-h-7 items-center pr-1">
        <h2 id="sidebar-settings-heading" className={headingClassName}>
          Settings
        </h2>
      </div>
      <ul className="space-y-0.5">
        {SETTINGS_SECTIONS.map((section, index) => (
          <li key={section.id}>
            <SidebarLink
              to={`/settings/${section.id}`}
              icon={ICONS[section.id]}
              onNavigate={onNavigate}
              // 「#/settings」だけのときは、最初の区分（アカウント）を選択中に見せる
              active={index === 0 && bare}
            >
              {section.title}
            </SidebarLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
