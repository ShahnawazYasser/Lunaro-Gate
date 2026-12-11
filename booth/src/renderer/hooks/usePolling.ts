import { useEffect, useRef } from 'react';

/**
 * Calls `fn` immediately and then every `intervalMs` until `shouldStop` is true
 * or the component unmounts. Ticks never overlap: a slow request skips ticks.
 */
export function usePolling(fn: () => Promise<void>, intervalMs: number, shouldStop: boolean): void {
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    if (shouldStop) return undefined;

    let stopped = false;
    let running = false;

    const tick = async (): Promise<void> => {
      if (stopped || running) return;
      running = true;
      try {
        await fnRef.current();
      } catch (error) {
        console.warn('[usePolling] tick failed', error);
      } finally {
        running = false;
      }
    };

    void tick();
    const id = setInterval(() => void tick(), intervalMs);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [intervalMs, shouldStop]);
}
