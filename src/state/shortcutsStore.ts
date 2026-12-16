import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

interface ShortcutsState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

/** キーボードショートカットの一覧（小窓）の開閉。? キー・Ctrl＋/・≡ のメニュー・コマンドパレットから開く */
export const shortcutsStore = createStore<ShortcutsState>()((set) => ({
  open: false,
  setOpen: (open) => {
    set({ open });
  },
}));

export function openShortcuts(): void {
  shortcutsStore.getState().setOpen(true);
}

export function useShortcutsOpen(): boolean {
  return useStore(shortcutsStore, (state) => state.open);
}
