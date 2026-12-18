'use client'
import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * False while rendering on the server and during hydration, true after.
 * Replaces the old `useEffect(() => setMounted(true), [])` pattern, which
 * forced an extra render pass on every mount.
 */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
