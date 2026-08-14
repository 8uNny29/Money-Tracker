import React from 'react';
import { UpdateSplash } from './UpdateSplash';
import { ErrorDialog, SlowConnectionDialog, UpdateErrorScreen } from './UpdateDialogs';
import { useOTAUpdate } from './useOTAUpdate';

interface UpdateSplashWrapperProps {
  children: React.ReactNode;
}

export function UpdateSplashWrapper({ children }: UpdateSplashWrapperProps) {
  const [state, controls] = useOTAUpdate();

  // Show error screen if update failed
  if (state.stage === 'error' && state.error) {
    return (
      <UpdateErrorScreen
        error={state.error}
        onTryAgain={controls.retry}
        onContinue={controls.continueToApp}
      />
    );
  }

  // Show app when ready
  if (state.stage === 'ready') {
    return <>{children}</>;
  }

  // Show splash with progress
  return (
    <>
      <UpdateSplash
        progress={state.progress}
        stage={state.stage === 'checking' ? 'checking' : state.stage === 'downloading' ? 'downloading' : 'applying'}
      />
      
      {/* Download failed dialog */}
      <ErrorDialog
        visible={state.stage === 'downloading' && state.error !== null}
        title="Download Failed"
        message="Could not download update. Check your connection."
        onRetry={controls.retry}
        onSkip={controls.continueToApp}
      />
      
      {/* Slow connection dialog */}
      <SlowConnectionDialog
        visible={state.isSlowConnection && state.stage === 'downloading'}
        onWait={() => {
          // Just dismiss dialog, continue waiting
        }}
        onContinue={controls.continueToApp}
      />
    </>
  );
}