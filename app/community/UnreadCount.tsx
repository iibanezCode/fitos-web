'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { notifications } from './notifications';

export const POLL_MS = 60_000;
type Store = { count: number | null; sync: (count: number) => void };
const Context = createContext<Store>({ count: null, sync: () => {} });

export function UnreadCountProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState<number | null>(null);
  const sync = useCallback((next: number) => setCount(next), []);
  useEffect(() => {
    let live = true;
    const refresh = () => { notifications.unreadCount().then(value => { if (live) setCount(value); }, () => {}); };
    refresh();
    window.addEventListener('focus', refresh);
    const timer = window.setInterval(refresh, POLL_MS);
    return () => { live = false; window.removeEventListener('focus', refresh); window.clearInterval(timer); };
  }, []);
  const value = useMemo(() => ({ count, sync }), [count, sync]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useUnreadCount = () => useContext(Context);
