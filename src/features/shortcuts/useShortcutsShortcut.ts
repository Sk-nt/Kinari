import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { isPlainShortcut } from '../../lib/keyboard';
import { openShortcuts } from '../../state/shortcutsStore';

/**
 * ショートカットの一覧を開くキー：入力欄の外の ?、どこでも Ctrl（Mac は ⌘）＋/。
 * Ctrl＋, で設定を開く。ほかのダイアログが開いているときは使わない
 */
export function useShortcutsShortcut(): void {
  const navigate = useNavigate();
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing) return;
      if (document.querySelector('[role="dialog"]')) return;
      const mod = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
      if (mod && event.key === '/') {
        event.preventDefault();
        openShortcuts();
        return;
      }
      if (mod && event.key === ',') {
        event.preventDefault();
        void navigate('/settings');
        return;
      }
      const target = event.target instanceof HTMLElement ? event.target : null;
      const input = target instanceof HTMLInputElement ? target : null;
      const keyTarget = target && {
        tagName: target.tagName,
        isContentEditable: target.isContentEditable,
        type: input?.type,
      };
      if (!isPlainShortcut(event, '?', keyTarget)) return;
      event.preventDefault();
      openShortcuts();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [navigate]);
}
