import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

/** 「すべてのタスク」の上の、未仕分けのタスクを仕分ける欄を開いているか（コマンドパレットからも開ける） */
const triageStore = createStore<{ open: boolean }>()(() => ({ open: false }));

export function useTriageOpen(): boolean {
  return useStore(triageStore, (state) => state.open);
}

export function setTriageOpen(open: boolean): void {
  triageStore.setState({ open });
}
