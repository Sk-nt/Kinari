import { createContext, useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** 画面上部のバーの左側（検索窓の反対側）に、画面ごとの部品（ノートのタイトルなど）を出すための差し込み口 */
const HeaderSlotContext = createContext<HTMLElement | null>(null);

export function HeaderSlotProvider({
  slot,
  children,
}: {
  slot: HTMLElement | null;
  children: ReactNode;
}) {
  return <HeaderSlotContext value={slot}>{children}</HeaderSlotContext>;
}

/** 中身を、画面上部のバーの左側に出す */
export function HeaderSlot({ children }: { children: ReactNode }) {
  const slot = useContext(HeaderSlotContext);
  return slot === null ? null : createPortal(children, slot);
}
