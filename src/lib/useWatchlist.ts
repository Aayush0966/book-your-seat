'use client'
import { useCallback, useSyncExternalStore } from 'react';

// A watchlist saved on this device (localStorage), shared by every card on
// the page through a window event so toggling one updates the others.
const KEY = 'bys-watchlist';
const EVENT = 'bys-watchlist-change';
const EMPTY: number[] = [];

// useSyncExternalStore needs a snapshot that only changes identity when the
// stored value does, so cache the parsed ids against the raw string.
let cachedRaw: string | null = null;
let cachedIds: number[] = EMPTY;
// Set when localStorage refuses writes: the list then lives for this page only.
let fallbackIds: number[] | null = null;

const read = (): number[] => {
  if (fallbackIds) return fallbackIds;
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cachedRaw) return cachedIds;
  cachedRaw = raw;
  try {
    const parsed = JSON.parse(raw || '[]');
    cachedIds = Array.isArray(parsed) ? parsed.filter((n) => Number.isInteger(n)) : EMPTY;
  } catch {
    cachedIds = EMPTY;
  }
  return cachedIds;
};

const subscribe = (onChange: () => void) => {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
};

export function useWatchlist() {
  const ids = useSyncExternalStore(subscribe, read, () => EMPTY);

  const toggle = useCallback((id: number) => {
    const current = read();
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage unavailable: keep it for this page only
      fallbackIds = next;
    }
    window.dispatchEvent(new Event(EVENT));
    return next.includes(id);
  }, []);

  return { ids, has: (id: number) => ids.includes(id), toggle };
}
