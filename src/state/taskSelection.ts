import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

/** ボードで選んでいるタスク（1 件だけ。画面を開き直すと消える） */
const selectionStore = createStore<{ id: string | null }>()(() => ({ id: null }));

/** そのタスクを選んでいるか（選んだものが変わったカードだけ描き直す） */
export function useTaskSelected(id: string): boolean {
  return useStore(selectionStore, (state) => state.id === id);
}

export function selectTask(id: string | null): void {
  selectionStore.setState({ id });
}
