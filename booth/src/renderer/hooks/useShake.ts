import { useCallback, useEffect, useRef, useState } from 'react';

const SHAKE_MS = 500;

export function useShake(): { shake: () => void; className: string } {
  const [active, setActive] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const shake = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setActive(true);
    timer.current = setTimeout(() => setActive(false), SHAKE_MS);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return { shake, className: active ? 'animate-shake' : '' };
}
