import { useStore } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';

interface HiddenListsState {
  ids: string[];
  toggle: (id: string) => void;
}

/** カレンダーで隠したリスト（この端末での見た目の設定なので localStorage に保存する。同期しない） */
const hiddenListsStore = createStore<HiddenListsState>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (id) => {
        set((state) => ({
          ids: state.ids.includes(id) ? state.ids.filter((x) => x !== id) : [...state.ids, id],
        }));
      },
    }),
    {
      name: 'kinari:hidden-calendar-lists',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ ids: state.ids }),
      merge: (persisted, current) => {
        const ids =
          typeof persisted === 'object' && persisted !== null && 'ids' in persisted
            ? persisted.ids
            : [];
        return {
          ...current,
          ids: Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : [],
        };
      },
    },
  ),
);

export function useHiddenListIds(): readonly string[] {
  return useStore(hiddenListsStore, (state) => state.ids);
}

export function toggleListHidden(id: string): void {
  hiddenListsStore.getState().toggle(id);
}

