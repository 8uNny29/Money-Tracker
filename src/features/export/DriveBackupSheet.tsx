import { View } from 'react-native';
import { formatBackupDateTime, formatFileSize, type DriveBackupFile } from '@/src/lib/drive';
import {
  AppText,
  Button,
  EmptyState,
  ErrorState,
  ListGroup,
  ListRow,
  LoadingState,
  Sheet,
} from '@/src/ui';

type DriveBackupSheetProps = {
  visible: boolean;
  backups: DriveBackupFile[];
  loading: boolean;
  error: string | null;
  restoringId: string | null;
  onClose: () => void;
  onRetry: () => void;
  onRestore: (file: DriveBackupFile) => void;
};

function sizeLabel(file: DriveBackupFile): string | null {
  if (!file.size) return null;
  const bytes = Number(file.size);
  if (!Number.isFinite(bytes)) return null;
  return formatFileSize(bytes);
}

export function DriveBackupSheet({
  visible,
  backups,
  loading,
  error,
  restoringId,
  onClose,
  onRetry,
  onRestore,
}: DriveBackupSheetProps) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Backup di Google Drive">
      {loading ? (
        <LoadingState label="Memuat backup..." />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : backups.length === 0 ? (
        <EmptyState
          title="Belum ada backup"
          hint="Buat backup dari layar Ekspor & cadangan agar file muncul di sini."
          icon="cloud"
        />
      ) : (
        <View className="pb-4">
          <ListGroup>
            {backups.map((file, index) => {
              const size = sizeLabel(file);
              return (
                <ListRow
                  key={file.id}
                  title={formatBackupDateTime(file.modifiedTime)}
                  subtitle={size ? `${file.name} · ${size}` : file.name}
                  icon="cloud"
                  divider={index < backups.length - 1}
                  trailing={
                    <Button
                      title={restoringId === file.id ? 'Memulihkan...' : 'Restore'}
                      variant="secondary"
                      size="sm"
                      loading={restoringId === file.id}
                      disabled={restoringId !== null}
                      onPress={() => onRestore(file)}
                    />
                  }
                />
              );
            })}
          </ListGroup>
          <AppText variant="caption" tone="muted" className="mt-3 px-1">
            Hanya 10 backup terbaru yang disimpan otomatis di folder Money Tracker.
          </AppText>
        </View>
      )}
    </Sheet>
  );
}
