import { Navigate } from 'react-router';
import { useStore } from 'zustand';
import { syncStore } from '../sync/session';

/**
 * ログインしたことも「ログインせずに使う」を選んだこともない端末では、ログインの画面（#/login）へ移す。
 * 判定は起動したときの 1 回だけ（sync/session.ts の welcome）
 */
export function WelcomeRedirect() {
  const welcome = useStore(syncStore, (state) => state.welcome);
  return welcome ? <Navigate to="/login" replace /> : null;
}
