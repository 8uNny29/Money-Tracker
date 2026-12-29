import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

export interface AsyncState<T> {
  data: T;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Loads async data with a stable "initial load only" flag so focus reloads
 * update the screen in place instead of flashing a full-screen spinner.
 */
export function useAsyncData<T>(
  loader: () => Promise<T>,
  initial: T,
  deps: readonly unknown[]
): AsyncState<T> {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const hasLoaded = useRef(false);

  useEffect(() => {
    let active = true;
    if (!hasLoaded.current) setLoading(true);
    setError(null);

    loader()
      .then((result) => {
        if (!active) return;
        hasLoaded.current = true;
        setData(result);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Gagal memuat data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  return { data, loading, error, reload };
}

const FOCUS_RELOAD_THROTTLE_MS = 1500;

/**
 * Reloads when the screen regains focus, skipping the initial mount and
 * throttling rapid back-and-forth navigation to avoid redundant queries.
 */
export function useReloadOnFocus(reload: () => void): void {
  const firstFocus = useRef(true);
  const lastReload = useRef(0);

  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      const now = Date.now();
      if (now - lastReload.current < FOCUS_RELOAD_THROTTLE_MS) return;
      lastReload.current = now;
      reload();
    }, [reload])
  );
}
