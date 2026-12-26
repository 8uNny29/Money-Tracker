import { useCallback, useEffect, useMemo, useState } from 'react';
import { useServices } from '@/src/data/services-context';
import { errorMessage } from '@/src/data/services/errors';
import type { RestoreCounts } from '@/src/data/services/backup';
import { backupFileName, type DriveBackupFile } from '@/src/lib/drive';
import { googleAuth } from './google-auth';
import type { GoogleDriveAccount } from './google-auth.types';
import { createGoogleDriveClient } from './google-drive-client';

type Busy = 'connect' | 'backup' | 'restore' | 'disconnect' | null;

export interface GoogleDriveBackupState {
  supported: boolean;
  available: boolean;
  account: GoogleDriveAccount | null;
  backups: DriveBackupFile[];
  loading: boolean;
  error: string | null;
  busy: Busy;
  connect: () => Promise<GoogleDriveAccount | null>;
  disconnect: () => Promise<void>;
  loadBackups: () => Promise<void>;
  backupNow: () => Promise<DriveBackupFile>;
  restoreBackup: (file: DriveBackupFile) => Promise<RestoreCounts>;
}

const SCOPE_REQUIRED_MESSAGE =
  'Izin Google Drive belum diberikan. Putuskan lalu hubungkan ulang akun.';

export function useGoogleDriveBackup(): GoogleDriveBackupState {
  const services = useServices();
  const [account, setAccount] = useState<GoogleDriveAccount | null>(null);
  const [backups, setBackups] = useState<DriveBackupFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<Busy>(null);

  const client = useMemo(
    () =>
      createGoogleDriveClient({
        getAccessToken: (forceRefresh) => googleAuth.getAccessToken(forceRefresh),
      }),
    []
  );

  useEffect(() => {
    if (!googleAuth.available) return;
    let active = true;
    setLoading(true);
    googleAuth
      .restoreSession()
      .then(async (session) => {
        if (!active || !session) return;
        setAccount(session);
        try {
          const files = await client.listBackups();
          if (active) setBackups(files);
        } catch {
          // silent: user can retry by opening the backup list
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [client]);

  const loadBackups = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setBackups(await client.listBackups());
    } catch (cause) {
      setError(errorMessage(cause, 'Daftar backup gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, [client]);

  const connect = useCallback(async () => {
    setBusy('connect');
    try {
      const next = await googleAuth.connect();
      if (!next) return null;
      setAccount(next);
      await loadBackups();
      return next;
    } finally {
      setBusy(null);
    }
  }, [loadBackups]);

  const disconnect = useCallback(async () => {
    setBusy('disconnect');
    try {
      await googleAuth.disconnect();
      client.resetFolderCache();
      setAccount(null);
      setBackups([]);
      setError(null);
    } finally {
      setBusy(null);
    }
  }, [client]);

  const backupNow = useCallback(async () => {
    setBusy('backup');
    try {
      const hasScope = await googleAuth.ensureDriveScope();
      if (!hasScope) throw new Error(SCOPE_REQUIRED_MESSAGE);
      const payload = await services.backupService.exportPayload();
      const file = await client.uploadBackup(
        backupFileName(),
        JSON.stringify(payload, null, 2)
      );
      await client.pruneBackups();
      await loadBackups();
      return file;
    } finally {
      setBusy(null);
    }
  }, [client, loadBackups, services]);

  const restoreBackup = useCallback(
    async (file: DriveBackupFile) => {
      setBusy('restore');
      try {
        const hasScope = await googleAuth.ensureDriveScope();
        if (!hasScope) throw new Error(SCOPE_REQUIRED_MESSAGE);
        const content = await client.downloadBackup(file.id);
        return await services.backupService.restore(content);
      } finally {
        setBusy(null);
      }
    },
    [client, services]
  );

  return {
    supported: googleAuth.supported,
    available: googleAuth.available,
    account,
    backups,
    loading,
    error,
    busy,
    connect,
    disconnect,
    loadBackups,
    backupNow,
    restoreBackup,
  };
}
