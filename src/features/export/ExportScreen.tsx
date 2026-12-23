import { useState } from 'react';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { printToFileAsync } from 'expo-print';
import { useServices } from '@/src/data/services-context';
import { errorMessage } from '@/src/data/services/errors';
import {
  AppText,
  Button,
  Card,
  ListGroup,
  ListRow,
  Screen,
  SectionHeader,
  confirmAction,
  notify,
} from '@/src/ui';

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
        `Akun ${counts.accounts}, kategori ${counts.categories}, transaksi ${counts.transactions}, utang ${counts.debts}, target ${counts.savingsTargets}.`
      );
    } catch (cause) {
      notify('Restore gagal', errorMessage(cause, 'Backup tidak dipulihkan.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen
      scroll
      edges={['bottom']}
      scrollProps={{ contentContainerStyle: { flexGrow: 1, paddingBottom: 32 } }}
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
    </Screen>
  );
}
