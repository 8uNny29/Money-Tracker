import { useState, useEffect, useCallback } from 'react';
import * as Updates from 'expo-updates';

export type UpdateStage = 'idle' | 'checking' | 'downloading' | 'applying' | 'ready' | 'error';

export interface UpdateState {
  stage: UpdateStage;
  progress: number;
  error: string | null;
  isSlowConnection: boolean;
  isUpdateAvailable: boolean;
}

export interface UpdateControls {
  retry: () => Promise<void>;
  continueToApp: () => void;
  applyUpdate: () => Promise<void>;
}

const TIMEOUTS = {
  CHECK: 10000, // 10 seconds
  DOWNLOAD: 30000, // 30 seconds
  SLOW_CONNECTION: 15000, // 15 seconds
};

export function useOTAUpdate(): [UpdateState, UpdateControls] {
  const [state, setState] = useState<UpdateState>({
    stage: 'idle',
    progress: 0,
    error: null,
    isSlowConnection: false,
    isUpdateAvailable: false,
  });

  const [shouldContinue, setShouldContinue] = useState(false);

  // Helper to update progress based on stage
  const updateProgress = useCallback((stage: 'checking' | 'downloading' | 'applying', percent: number) => {
    let finalProgress = 0;
    
    if (stage === 'checking') {
      finalProgress = Math.min(percent * 0.2, 20); // 0-20%
    } else if (stage === 'downloading') {
      finalProgress = 20 + Math.min(percent * 0.7, 70); // 20-90%
    } else if (stage === 'applying') {
      finalProgress = 90 + Math.min(percent * 0.1, 10); // 90-100%
    }

    setState(prev => ({ ...prev, progress: finalProgress }));
  }, []);

  const checkForUpdate = useCallback(async () => {
    // Skip in development mode
    if (__DEV__) {
      console.log('[OTA] Skipping update check - development mode');
      setShouldContinue(true);
      return;
    }

    try {
      console.log('[OTA] Starting update check...');
      setState(prev => ({ ...prev, stage: 'checking', progress: 0, error: null }));
      updateProgress('checking', 30);

      const checkPromise = Updates.checkForUpdateAsync();
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Check timeout')), TIMEOUTS.CHECK)
      );

      const update = await Promise.race([checkPromise, timeoutPromise]);
      updateProgress('checking', 100);

      if (update.isAvailable) {
        console.log('[OTA] Update available:', update.manifest);
        setState(prev => ({ ...prev, isUpdateAvailable: true }));
        await downloadUpdate();
      } else {
        console.log('[OTA] No update available');
        setShouldContinue(true);
      }
    } catch (error) {
      console.error('[OTA] Check failed:', error);
      // Skip and continue to app on check failure
      setShouldContinue(true);
    }
  }, [updateProgress]);

  const downloadUpdate = useCallback(async () => {
    try {
      console.log('[OTA] Starting download...');
      setState(prev => ({ ...prev, stage: 'downloading', progress: 20 }));

      // Slow connection detection
      const slowConnectionTimer = setTimeout(() => {
        setState(prev => ({ ...prev, isSlowConnection: true }));
      }, TIMEOUTS.SLOW_CONNECTION);

      const downloadPromise = Updates.fetchUpdateAsync();
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Download timeout')), TIMEOUTS.DOWNLOAD)
      );

      // Simulate progress (expo-updates doesn't provide real progress)
      const progressInterval = setInterval(() => {
        setState(prev => {
          if (prev.progress < 85) {
            return { ...prev, progress: prev.progress + 5 };
          }
          return prev;
        });
      }, 1000);

      const result = await Promise.race([downloadPromise, timeoutPromise]);
      
      clearTimeout(slowConnectionTimer);
      clearInterval(progressInterval);

      if (result.isNew) {
        console.log('[OTA] Download complete, applying update...');
        setState(prev => ({ ...prev, stage: 'applying', progress: 90 }));
        updateProgress('applying', 50);
        
        await new Promise(resolve => setTimeout(resolve, 500)); // Brief pause
        updateProgress('applying', 100);
        
        console.log('[OTA] Reloading app...');
        await Updates.reloadAsync();
      } else {
        console.log('[OTA] Update not new, continuing...');
        setShouldContinue(true);
      }
    } catch (error) {
      console.error('[OTA] Download failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setState(prev => ({ 
        ...prev, 
        stage: 'error', 
        error: errorMessage,
        isSlowConnection: false,
      }));
    }
  }, [updateProgress]);

  const retry = useCallback(async () => {
    console.log('[OTA] Retrying update...');
    setState(prev => ({ ...prev, error: null, isSlowConnection: false }));
    await checkForUpdate();
  }, [checkForUpdate]);

  const continueToApp = useCallback(() => {
    console.log('[OTA] User chose to continue to app');
    setShouldContinue(true);
  }, []);

  const applyUpdate = useCallback(async () => {
    console.log('[OTA] Applying update manually...');
    setState(prev => ({ ...prev, stage: 'applying', progress: 90 }));
    await Updates.reloadAsync();
  }, []);

  // Start check on mount
  useEffect(() => {
    checkForUpdate();
  }, []);

  return [
    { ...state, stage: shouldContinue ? 'ready' : state.stage },
    { retry, continueToApp, applyUpdate },
  ];
}