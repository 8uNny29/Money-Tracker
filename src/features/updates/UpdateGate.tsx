import type { ReactNode } from 'react';
import { UpdateDialog, UpdateErrorScreen } from './UpdateDialogs';
import { UpdateSplash } from './UpdateSplash';
import { useOTAUpdate } from './useOTAUpdate';

export function UpdateGate({ children }: { children: ReactNode }) {
  const { state, retry, continueToApp, dismissSlowWarning } = useOTAUpdate();

  if (state.stage === 'ready') return <>{children}</>;

  if (state.stage === 'error') {
    return (
      <UpdateErrorScreen
        error={state.error ?? 'Terjadi kesalahan.'}
        onRetry={retry}
        onContinue={continueToApp}
      />
    );
  }

  return (
    <>
      <UpdateSplash progress={state.progress} stage={state.stage} />
      {state.slowConnection && state.stage === 'downloading' && (
        <UpdateDialog
          title="Koneksi lambat"
          message="Unduhan lebih lama dari biasanya. Tetap tunggu atau lanjut tanpa pembaruan?"
          primaryLabel="Tetap tunggu"
          onPrimary={dismissSlowWarning}
          secondaryLabel="Lanjut"
          onSecondary={continueToApp}
        />
      )}
    </>
  );
}
