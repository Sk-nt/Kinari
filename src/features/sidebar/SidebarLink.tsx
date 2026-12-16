import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { cx } from '../../lib/cx';

export interface SidebarProps {
  /** リンクを選んだとき（スマホではドロワーを閉じるのに使う） */
  onNavigate?: () => void;
}

export function SidebarLink({
  to,
  icon,
  children,
  onNavigate,
  end,
  count,
  countLabel = '未完了',
  alert = false,
  active = false,
}: {
  to: string;
  icon: ReactNode;
  children: ReactNode;
  onNavigate: (() => void) | undefined;
  end?: boolean;
  /** 右端に出す件数（0 なら出さない） */
  count?: number;
  /** 件数の読み上げ（「未完了 3 件」の「未完了」） */
  countLabel?: string;
  /** 件数を目立たせる（期限切れなど） */
  alert?: boolean;
  /** その画面でなくても選択中の見た目にする（ノートを開いているときの、入っているフォルダなど） */
  active?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cx(
          'flex min-h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors [&_svg]:size-4 [&_svg]:shrink-0',
          // 選択中はクイックカレンダーで選んだ日と同じ、細い枠の付いた明るい面にする
          isActive || active
            ? 'bg-paper font-medium text-ink ring-1 ring-line'
            : 'text-ink-muted hover:bg-paper hover:text-ink',
        )
      }
    >
      <span aria-hidden="true">{icon}</span>
      <span className="flex-1 truncate">{children}</span>
      {count !== undefined && count > 0 && (
        <span
          className={cx(
            'text-xs tabular-nums',
            alert ? 'font-medium text-red-700' : 'text-ink-muted',
          )}
        >
          <span className="sr-only">{countLabel === '' ? '（' : `（${countLabel} `}</span>
          {count}
          <span className="sr-only"> 件）</span>
        </span>
      )}
    </NavLink>
  );
}
