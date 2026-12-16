import { useStore } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';

interface SidePanelState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

/**
 * パソコンの幅で、アイコンの列の右に一覧（サイドパネル）を出しているか。
 * はじめは閉じていて、アイコンで開け閉めする。この端末での見た目なので localStorage に保存する
 */
export const sidePanelStore = createStore<SidePanelState>()(
  persist(
    (set) => ({
      open: false,
      setOpen: (open) => {
        set({ open });
      },
    }),
    {
      name: 'ledger:side-panel',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ open: state.open }),
      merge: (persisted, current) => ({
        ...current,
        open:
          typeof persisted === 'object' &&
          persisted !== null &&
          'open' in persisted &&
          persisted.open === true,
      }),
    },
  ),
);

export function useSidePanelOpen(): boolean {
  return useStore(sidePanelStore, (state) => state.open);
}
