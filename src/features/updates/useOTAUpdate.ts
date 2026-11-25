import { useCallback, useEffect, useRef, useState } from 'react';
import * as Updates from 'expo-updates';

export type UpdateStage = 'checking' | 'downloading' | 'applying' | 'ready' | 'error';

export interface UpdateState {
  stage: UpdateStage;
  progress: number;
  error: string | null;
  slowConnection: boolean;
}

const CHECK_TIMEOUT_MS = 10000;
const DOWNLOAD_TIMEOUT_MS = 30000;
const SLOW_CONNECTION_MS = 15000;

const INITIAL_STATE: UpdateState = {
  stage: 'checking',
  progress: 0,
  error: null,
  slowConnection: false,
};

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(message)), ms);
    }),
  ]);
}

export function useOTAUpdate() {
  const [state, setState] = useState<UpdateState>(INITIAL_STATE);
  const mounted = useRef(true);

  useEffect(() => {
    return () => {
      mounted.current = false;
    };
  }, []);

  const update = useCallback((patch: Partial<UpdateState>) => {
    if (mounted.current) setState((current) => ({ ...current, ...patch }));
  }, []);

  const download = useCallback(async () => {
    update({ stage: 'downloading', progress: 20, error: null, slowConnection: false });

    const slowTimer = setTimeout(() => update({ slowConnection: true }), SLOW_CONNECTION_MS);
    const progressTimer = setInterval(() => {
      setState((current) =>
        current.stage === 'downloading' && current.progress < 85
          ? { ...current, progress: current.progress + 5 }
          : current
      );
    }, 1000);

    try {
      const result = await withTimeout(
        Updates.fetchUpdateAsync(),
        DOWNLOAD_TIMEOUT_MS,
        'Unduhan melebihi batas waktu.'
      );

      if (!result.isNew) {
        update({ stage: 'ready', progress: 100 });
        return;
      }

      update({ stage: 'applying', progress: 92 });
      await Updates.reloadAsync();
    } catch (error) {
      update({
        stage: 'error',
        error: error instanceof Error ? error.message : 'Unduhan gagal.',
        slowConnection: false,
      });
    } finally {
      clearTimeout(slowTimer);
      clearInterval(progressTimer);
    }
  }, [update]);

  const check = useCallback(async () => {
    if (__DEV__) {
      update({ stage: 'ready', progress: 100 });
      return;
    }

    update({ stage: 'checking', progress: 10, error: null, slowConnection: false });

    try {
      const result = await withTimeout(
        Updates.checkForUpdateAsync(),
        CHECK_TIMEOUT_MS,
        'Pemeriksaan update melebihi batas waktu.'
      );

      if (result.isAvailable) {
        await download();
      } else {
        update({ stage: 'ready', progress: 100 });
      }
    } catch {
      update({ stage: 'ready', progress: 100 });
    }
  }, [download, update]);

  useEffect(() => {
    void check();
  }, [check]);

  const dismissSlowWarning = useCallback(() => {
    update({ slowConnection: false });
  }, [update]);

  return {
    state,
    retry: check,
    continueToApp: () => update({ stage: 'ready', progress: 100, slowConnection: false }),
    dismissSlowWarning,
  };
}
