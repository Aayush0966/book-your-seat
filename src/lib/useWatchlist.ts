'use client'
import { useCallback, useEffect, useState } from 'react';

// A watchlist saved on this device (localStorage), shared by every card on
// the page through a window event so toggling one updates the others.
const KEY = 'bys-watchlist';
const EVENT = 'bys-watchlist-change';

const read = (): number[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((n) => Number.isInteger(n)) : [];
  } catch {
    return [];
  }
};

export function useWatchlist() {
  const [ids, setIds] = useState<number[]>([]);

  useEffect(() => {
    setIds(read());
    const sync = () => setIds(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggle = useCallback((id: number) => {
    const current = read();
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage unavailable: keep it for this page only
    }
    setIds(next);
    window.dispatchEvent(new Event(EVENT));
    return next.includes(id);
  }, []);

  return { ids, has: (id: number) => ids.includes(id), toggle };
}
