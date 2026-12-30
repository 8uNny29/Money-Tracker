import { useState } from 'react';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { printToFileAsync } from 'expo-print';
import { useServices } from '@/src/data/services-context';
import { errorMessage } from '@/src/data/services/errors';
import { formatBackupDateTime, type DriveBackupFile } from '@/src/lib/drive';
import {
  AppText,
  Button,
  Card,
  ListGroup,
  ListRow,
  Screen,
  SectionHeader,
  confirmAction,
  layout,
  notify,
} from '@/src/ui';
import { DriveBackupSheet } from './DriveBackupSheet';
import { useGoogleDriveBackup } from './useGoogleDriveBackup';

type Busy = 'csv' | 'json' | 'pdf' | 'restore' | null;

async function shareOrNotify(file: File, label: string): Promise<void> {
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/octet-stream' });
  } else {
    notify('Tersimpan', `${label} disimpan di ${file.uri}`);
  }
}

export default function ExportScreen() {
  const services = useServices();
  const [busy, setBusy] = useState<Busy>(null);
  const [driveSheetOpen, setDriveSheetOpen] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const drive = useGoogleDriveBackup();

  const handleCsv = async () => {
    setBusy('csv');
    try {
      const csv = await services.backupService.buildCsv();
      const file = new File(Paths.document, `transaksi_${Date.now()}.csv`);
      file.create({ overwrite: true });
      file.write(csv);
      await shareOrNotify(file, 'CSV');
    } catch (cause) {
      notify('Gagal mengekspor CSV', errorMessage(cause, 'File tidak dibuat.'));
    } finally {
      setBusy(null);
    }
  };

  const handleJson = async () => {
    setBusy('json');
    try {
      const payload = await services.backupService.exportPayload();
      const file = new File(Paths.document, `backup_${Date.now()}.json`);
      file.create({ overwrite: true });
      file.write(JSON.stringify(payload, null, 2));
      await shareOrNotify(file, 'Backup');
    } catch (cause) {
      notify('Gagal membuat backup', errorMessage(cause, 'File tidak dibuat.'));
    } finally {
      setBusy(null);
    }
  };

  const handlePdf = async () => {
    setBusy('pdf');
    try {
      const html = await services.backupService.buildPdfHtml();
      const { uri } = await printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
      } else {
        notify('Tersimpan', `PDF disimpan di ${uri}`);
      }
    } catch (cause) {
      notify('Gagal membuat PDF', errorMessage(cause, 'Laporan tidak dibuat.'));
    } finally {
      setBusy(null);
    }
  };

  const handleRestore = async () => {
    const confirmed = await confirmAction({
      title: 'Restore backup',
      message:
        'Semua data saat ini akan diganti dengan isi file backup. Tindakan ini tidak bisa dibatalkan.',
      confirmLabel: 'Restore',
      destructive: true,
    });
    if (!confirmed) return;

    setBusy('restore');
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (picked.canceled || picked.assets.length === 0) return;

      const file = new File(picked.assets[0].uri);
      const content = await file.text();
      const counts = await services.backupService.restore(content);

      notify(
        'Restore selesai',
        `Akun ${counts.accounts}, kategori ${counts.categories}, transaksi ${counts.transactions}, utang ${counts.debts}, target ${counts.savingsTargets}, anggaran ${counts.budgets}, jadwal ${counts.recurringRules}.`
      );
    } catch (cause) {
      notify('Restore gagal', errorMessage(cause, 'Backup tidak dipulihkan.'));
    } finally {
      setBusy(null);
    }
  };

  const handleDriveConnect = async () => {
    try {
      await drive.connect();
    } catch (cause) {
      notify('Gagal terhubung', errorMessage(cause, 'Akun Google tidak terhubung.'));
    }
  };

  const handleDriveDisconnect = async () => {
    const confirmed = await confirmAction({
      title: 'Putuskan Google Drive',
      message: 'Backup yang sudah tersimpan di Google Drive tetap ada dan bisa dihubungkan lagi.',
      confirmLabel: 'Putuskan',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await drive.disconnect();
    } catch (cause) {
      notify('Gagal memutuskan akun', errorMessage(cause, 'Akun Google masih terhubung.'));
    }
  };

  const handleDriveBackup = async () => {
    try {
      const file = await drive.backupNow();
      notify('Backup tersimpan', `${file.name} tersimpan di folder Money Tracker.`);
    } catch (cause) {
      notify('Backup gagal', errorMessage(cause, 'Backup tidak tersimpan ke Google Drive.'));
    }
  };

  const handleDriveOpenList = async () => {
    setDriveSheetOpen(true);
    if (!drive.loading) await drive.loadBackups();
  };

  const handleDriveRestore = async (file: DriveBackupFile) => {
    const confirmed = await confirmAction({
      title: 'Restore dari Google Drive',
      message:
        'Semua data di perangkat akan diganti dengan isi backup dari Google Drive. Tindakan ini tidak bisa dibatalkan.',
      confirmLabel: 'Restore',
      destructive: true,
    });
    if (!confirmed) return;

    setDriveSheetOpen(false);
    setRestoringId(file.id);
    try {
      const counts = await drive.restoreBackup(file);
      notify(
        'Restore selesai',
        `Akun ${counts.accounts}, kategori ${counts.categories}, transaksi ${counts.transactions}, utang ${counts.debts}, target ${counts.savingsTargets}, anggaran ${counts.budgets}, jadwal ${counts.recurringRules}.`
      );
    } catch (cause) {
      notify('Restore gagal', errorMessage(cause, 'Backup tidak dipulihkan.'));
    } finally {
      setRestoringId(null);
    }
  };

  const latestBackup = drive.backups[0];
  const driveBusy = drive.busy !== null || restoringId !== null;

  return (
    <Screen
      scroll
      edges={['bottom']}
      scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: layout.bottomInset.form } }}
    >
      <AppText variant="caption" tone="muted" className="mb-5">
        Data tersimpan di perangkat ini. Buat backup rutin agar aman.
      </AppText>

      <SectionHeader title="Ekspor" />
      <ListGroup className="mb-5">
        <ListRow
          title="CSV transaksi"
          subtitle="Semua transaksi dengan nama akun, siap dibuka di spreadsheet."
          icon="file-text"
          divider
          trailing={
            <Button
              title={busy === 'csv' ? 'Menyiapkan...' : 'Ekspor CSV'}
              variant="secondary"
              size="sm"
              onPress={handleCsv}
              loading={busy === 'csv'}
            />
          }
        />
        <ListRow
          title="Laporan PDF"
          subtitle="Ringkasan saldo, akun, dan 50 transaksi terakhir."
          icon="printer"
          trailing={
            <Button
              title={busy === 'pdf' ? 'Menyiapkan...' : 'Buat PDF'}
              variant="secondary"
              size="sm"
              onPress={handlePdf}
              loading={busy === 'pdf'}
            />
          }
        />
      </ListGroup>

      <SectionHeader title="Backup" />
      <ListGroup className="mb-5">
        <ListRow
          title="Backup JSON"
          subtitle="Semua tabel termasuk relasi, bisa dipulihkan utuh."
          icon="download"
          trailing={
            <Button
              title={busy === 'json' ? 'Menyiapkan...' : 'Buat backup'}
              size="sm"
              onPress={handleJson}
              loading={busy === 'json'}
            />
          }
        />
      </ListGroup>

      {drive.supported && (
        <>
          <SectionHeader title="Google Drive" />
          {!drive.available ? (
            <ListGroup className="mb-5">
              <ListRow
                title="Backup Google Drive"
                subtitle="Belum dikonfigurasi di build ini."
                icon="cloud"
              />
            </ListGroup>
          ) : !drive.account ? (
            <ListGroup className="mb-2">
              <ListRow
                title="Hubungkan Google Drive"
                subtitle="Backup manual ke folder Money Tracker. Akses hanya file yang dibuat aplikasi."
                icon="cloud"
                trailing={
                  <Button
                    title={drive.busy === 'connect' ? 'Menghubungkan...' : 'Hubungkan'}
                    size="sm"
                    onPress={handleDriveConnect}
                    loading={drive.busy === 'connect'}
                    disabled={driveBusy}
                  />
                }
              />
            </ListGroup>
          ) : (
            <ListGroup className="mb-2">
              <ListRow
                title={drive.account.email}
                subtitle={
                  drive.account.name
                    ? `Terhubung sebagai ${drive.account.name}`
                    : 'Terhubung ke Google Drive'
                }
                icon="user"
                divider
                trailing={
                  <Button
                    title="Putuskan"
                    variant="ghost"
                    size="sm"
                    textTone="danger"
                    onPress={handleDriveDisconnect}
                    disabled={driveBusy}
                  />
                }
              />
              <ListRow
                title="Backup sekarang"
                subtitle={
                  latestBackup
                    ? `Terakhir: ${formatBackupDateTime(latestBackup.modifiedTime)}`
                    : 'Belum ada backup di Drive.'
                }
                icon="upload-cloud"
                divider
                trailing={
                  <Button
                    title={drive.busy === 'backup' ? 'Menyimpan...' : 'Backup'}
                    size="sm"
                    onPress={handleDriveBackup}
                    loading={drive.busy === 'backup'}
                    disabled={driveBusy}
                  />
                }
              />
              <ListRow
                title="Pulihkan dari Drive"
                subtitle="Pilih backup dari folder Money Tracker."
                icon="download-cloud"
                trailing={
                  <Button
                    title="Pilih backup"
                    variant="secondary"
                    size="sm"
                    onPress={handleDriveOpenList}
                    disabled={driveBusy}
                  />
                }
              />
            </ListGroup>
          )}
          <AppText variant="caption" tone="muted" className="mb-5 px-1">
            Akses Google Drive hanya untuk file yang dibuat aplikasi ini. 10 backup terbaru disimpan
            otomatis di folder Money Tracker.
          </AppText>
        </>
      )}

      <Card className="border-2 border-danger-light dark:border-danger-dark">
        <AppText variant="subtitle" tone="danger">
          Restore dari backup
        </AppText>
        <AppText variant="caption" tone="muted" className="mt-1 mb-3">
          Mengganti seluruh data saat ini dengan isi file backup versi terbaru.
        </AppText>
        <Button
          title={busy === 'restore' ? 'Memulihkan...' : 'Pilih file backup'}
          variant="danger"
          onPress={handleRestore}
          loading={busy === 'restore'}
        />
      </Card>

      <DriveBackupSheet
        visible={driveSheetOpen}
        backups={drive.backups}
        loading={drive.loading}
        error={drive.error}
        restoringId={restoringId}
        onClose={() => setDriveSheetOpen(false)}
        onRetry={() => void drive.loadBackups()}
        onRestore={(file) => void handleDriveRestore(file)}
      />
    </Screen>
  );
}
