import type { ReactNode } from 'react';
import { LoadingState, ErrorState, EmptyState } from './states';

type DataStateProps = {
  loading: boolean;
  error: string | null;
  empty: boolean;
  onRetry: () => void;
  emptyTitle: string;
  emptyHint?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  children: ReactNode;
};

export function DataState({
  loading,
  error,
  empty,
  onRetry,
  emptyTitle,
  emptyHint,
  emptyActionLabel,
  onEmptyAction,
  children,
}: DataStateProps) {
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (empty) {
    return (
      <EmptyState
        title={emptyTitle}
        hint={emptyHint}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }
  return <>{children}</>;
}
