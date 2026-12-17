import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  /** 見出しの代わりに出すもの（その場で名前を変えられる欄など。見出し h1 はその中で置く） */
  heading?: ReactNode;
  description?: string;
  actions?: ReactNode;
}

/** 各画面の見出し。検索は上部メニューの右の検索窓から */
export function PageHeader({ title, heading, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-4">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
        {heading ?? <h1 className="text-xl font-semibold tracking-wide text-ink">{title}</h1>}
        {description && <p className="text-sm text-ink-muted">{description}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    </header>
  );
}
