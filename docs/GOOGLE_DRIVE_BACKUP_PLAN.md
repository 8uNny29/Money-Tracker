# Rencana: Backup & Restore Manual ke Google Drive (`drive.file`)

Status: **menunggu konfirmasi**. Dokumen ini adalah acuan kerja; belum ada kode yang diubah.

## 1. Keputusan yang sudah dikonfirmasi

| Topik | Keputusan |
| --- | --- |
| Library autentikasi | `@react-native-google-signin/google-signin` (versi 17.x, mendukung Expo 54 / RN 0.81 / new architecture) |
| Strategi penyimpanan | Riwayat bertimestamp; setiap backup membuat file baru; simpan 10 terbaru, sisanya dihapus otomatis |
| Lokasi di Drive | Folder `Money Tracker` di My Drive (dibuat otomatis bila belum ada) |
| Scope | `https://www.googleapis.com/auth/drive.file` saja (non-sensitif, hanya file yang dibuat/dibuka aplikasi) |
| Penempatan UI | Bagian baru "Google Drive" di layar **Ekspor & cadangan** (`ExportScreen`), tanpa route baru |
| Format backup | Tetap backup JSON v5 yang sudah ada (`backupService.exportPayload()` / `restore()`) |
| Platform | Android dan iOS native. Web tidak menampilkan fitur ini (stub aman untuk build web) |

## 2. Tujuan dan ruang lingkup

Tujuan:

1. Pengguna bisa menghubungkan akun Google lalu membuat backup manual ke Google Drive.
2. Pengguna bisa melihat daftar backup terbaru di Drive dan memulihkan salah satunya.
3. Backup memakai format v5 yang sama dengan backup JSON lokal; restore memakai validasi dan transaksi database yang sudah ada.
4. Fitur tidak mengubah data lokal selain saat restore, tidak menyimpan token di database, dan tidak menambah dependency di luar yang diperlukan.

Di luar lingkup (tidak dikerjakan):

- Backup otomatis/terjadwal, sinkronisasi dua arah, atau backup realtime.
- Enkripsi backup, password, atau penyimpanan kunci di server.
- Penyimpanan di `appDataFolder` (butuh scope `drive.appdata`, bukan `drive.file`).
- Dukungan Google Drive di web atau Expo Go.
- Perubahan skema SQLite, format backup v5, ekspor CSV/PDF/JSON lokal, atau refactor layar lain.
- Penyedia cloud lain selain Google Drive.

## 3. Arsitektur

Arah dependensi tetap `app -> features -> data/ui/lib -> db`.

```
ExportScreen
  ├─ useGoogleDriveBackup (hook state & aksi)
  │    ├─ google-auth.ts (native) / google-auth.web.ts (stub)
  │    ├─ google-drive-client.ts (REST Drive API, fetch + retry 401)
  │    └─ useServices().backupService (exportPayload / restore)
  └─ DriveBackupSheet (daftar backup dari Drive)
```

Modul murni `src/lib/drive.ts` tidak mengimpor React, Expo, atau native module sehingga bisa diuji dengan `node --test`.

### Alur utama

**Hubungkan akun**

1. `GoogleSignin.configure({ webClientId, iosClientId?, scopes: [DRIVE_FILE_SCOPE] })` dipanggil sekali.
2. `hasPlayServices({ showPlayServicesUpdateDialog: true })` (Android) lalu `signIn()`.
3. Pastikan scope `drive.file` ada di `scopes` hasil sign-in; bila belum, panggil `addScopes({ scopes: [DRIVE_FILE_SCOPE] })`.
4. Simpan `email`/`name` di state React (bukan database), lalu muat daftar backup.

**Backup sekarang**

1. Ambil access token lewat `getTokens()`.
2. Cari folder `Money Tracker`; buat bila tidak ada.
3. Bangun payload `backupService.exportPayload()`, stringify, lalu upload multipart ke folder.
4. Muat ulang daftar backup; bila lebih dari 10, hapus yang paling lama (best-effort, kegagalan hapus tidak membatalkan backup yang sudah tersimpan).
5. Tampilkan notifikasi sukses.

**Restore**

1. Pengguna membuka sheet daftar backup lalu memilih "Restore".
2. Konfirmasi destruktif (`confirmAction`).
3. Download file (`alt=media`) lalu panggil `backupService.restore(content)`.
4. Tampilkan ringkasan jumlah data yang dipulihkan; layar lain memuat ulang data saat fokus kembali.

**Putuskan akun**

1. Konfirmasi singkat (file di Drive tetap ada).
2. `GoogleSignin.signOut()`, bersihkan state akun, daftar backup, dan cache folder.

## 4. Konfigurasi build dan Google Cloud

### 4.1 Dependency

- Tambah `@react-native-google-signin/google-signin` (`npx expo install @react-native-google-signin/google-signin`, target 17.x).
- Butuh rebuild native (`npx expo run:android` / EAS Build); tidak bisa lewat Expo Go atau OTA saja.

### 4.2 `app.config.js`

Tambahkan `app.config.js` yang menerima `config` dari `app.json` (app.json tetap sumber konfigurasi):

- Baca `process.env.GOOGLE_WEB_CLIENT_ID` dan `process.env.GOOGLE_IOS_CLIENT_ID`.
- Isi `expo.extra.googleDrive = { webClientId, iosClientId }` agar bisa dibaca aplikasi lewat `Constants.expoConfig?.extra?.googleDrive`.
- Bila `GOOGLE_IOS_CLIENT_ID` tersedia, tambahkan plugin `@react-native-google-signin/google-signin` dengan `iosUrlScheme` turunan client ID iOS (`com.googleusercontent.apps.<id>`).
- Android tidak butuh `google-services.json` karena tidak memakai Firebase; autolinking menangani native module.
- Client ID bukan rahasia; **jangan pernah** menaruh client secret di aplikasi.

Catatan: nilai client ID ikut tertanam di build. Perubahan env memerlukan build baru, bukan hanya OTA update.

### 4.3 Persiapan manual Google Cloud (untuk uji native)

1. Aktifkan **Google Drive API** di project Google Cloud.
2. Atur OAuth consent screen; tambahkan scope `.../auth/drive.file` (non-sensitif). Bila status masih testing, tambahkan akun penguji.
3. Buat OAuth client:
   - **Web application** → dipakai sebagai `webClientId` (semua platform).
   - **Android** → package `com.bunny.moneytracker` + SHA-1 keystore debug untuk pengembangan dan SHA-1 keystore EAS/release untuk build rilis.
   - **iOS** (opsional) → bundle ID + reversed client ID untuk `iosUrlScheme`/`iosClientId`.
4. Set `GOOGLE_WEB_CLIENT_ID` dan (bila perlu) `GOOGLE_IOS_CLIENT_ID` di `.env` lokal / environment EAS Build.
5. Rebuild aplikasi native.

## 5. File yang dibuat/diubah

| File | Status | Tanggung jawab |
| --- | --- | --- |
| `package.json` | ubah | Tambah dependency `@react-native-google-signin/google-signin` |
| `app.config.js` | baru | Baca env client ID, isi `extra.googleDrive`, pasang plugin iOS secara kondisional |
| `src/lib/drive.ts` | baru | Helper murni: nama file, query Drive, URL, multipart upload, pruning, format ukuran/waktu, pesan error |
| `src/lib/__tests__/drive.test.ts` | baru | Unit test helper murni |
| `src/features/export/google-auth.types.ts` | baru | Kontrak `GoogleAuthApi` dan tipe akun/config |
| `src/features/export/google-auth.ts` | baru | Implementasi native: configure, sign-in, silent restore, scope, token, sign-out, mapping error |
| `src/features/export/google-auth.web.ts` | baru | Stub web (`available: false`) agar native module tidak dibundel/dievaluasi di web |
| `src/features/export/google-drive-client.ts` | baru | Klien REST Drive: folder, list, upload multipart, download, delete, retry 401, timeout |
| `src/features/export/__tests__/google-drive-client.test.ts` | baru | Unit test klien dengan `fetch` palsu (tanpa RN) |
| `src/features/export/useGoogleDriveBackup.ts` | baru | Hook state: sesi, daftar backup, busy, aksi connect/backup/restore/disconnect |
| `src/features/export/DriveBackupSheet.tsx` | baru | Sheet daftar backup Drive (loading/kosong/error + tombol Restore) |
| `src/features/export/ExportScreen.tsx` | ubah | Tambah section "Google Drive" dan integrasi hook/sheet |
| `README.md` | ubah | Dokumentasi fitur dan env/setup Google Drive |
| `DESIGN.md` | ubah | Perbarui peta layar "Ekspor & cadangan" |

## 6. Detail teknis

### 6.1 Helper murni (`src/lib/drive.ts`)

Konstanta:

- `DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file'`
- `DRIVE_FOLDER_NAME = 'Money Tracker'`
- `DRIVE_BACKUP_PREFIX = 'money-tracker-backup-'`
- `MAX_DRIVE_BACKUPS = 10`

Fungsi:

- `backupFileName(date?: Date): string` → `money-tracker-backup-YYYY-MM-DDTHH-mm-ss.json` (waktu lokal, aman untuk nama file Drive).
- `formatBackupDateTime(iso: string): string` → label `id-ID` tanggal + jam untuk UI.
- `formatFileSize(bytes: number): string` → `B`, `KB`, `MB`.
- `escapeDriveQueryValue(value: string): string` → escape `\` dan `'` untuk query `q`.
- `buildFolderQuery(): string` → `name = 'Money Tracker' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`.
- `buildBackupsQuery(folderId: string): string` → `'<folderId>' in parents and trashed = false and name contains 'money-tracker-backup-'`.
- `buildDriveFilesUrl(params)` / `buildUploadUrl(params)` → URL dengan `encodeURIComponent`.
- `buildUploadMetadata(fileName, folderId): string` → JSON metadata `{ name, mimeType: 'application/json', parents: [folderId] }`.
- `buildMultipartUpload(metadataJson, content, boundary): { contentType, body }` → body `multipart/related` dengan CRLF sesuai spesifikasi Google Drive.
- `selectBackupsToDelete(files, max = 10): string[]` → urutkan `modifiedTime` terbaru, kembalikan id di luar 10 terbaru.
- `describeDriveHttpError(status, body?): string` → pesan Bahasa Indonesia yang menyebut sebab dan akibat.
- `DriveApiError` (kelas error dengan `status`).

### 6.2 Klien REST Drive (`google-drive-client.ts`)

Endpoint yang dipakai:

| Operasi | Request |
| --- | --- |
| Cari folder | `GET https://www.googleapis.com/drive/v3/files?q=...&fields=files(id,name)&pageSize=10` |
| Buat folder | `POST https://www.googleapis.com/drive/v3/files?fields=id` body `{ name, mimeType: 'application/vnd.google-apps.folder' }` |
| Daftar backup | `GET https://www.googleapis.com/drive/v3/files?q=...&fields=files(id,name,size,modifiedTime)&orderBy=modifiedTime desc&pageSize=100` |
| Upload backup | `POST https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,modifiedTime` body `multipart/related` |
| Download backup | `GET https://www.googleapis.com/drive/v3/files/{id}?alt=media` |
| Hapus backup lama | `DELETE https://www.googleapis.com/drive/v3/files/{id}` (404 dianggap sudah terhapus) |

Perilaku klien:

- Semua request memakai header `Authorization: Bearer <accessToken>`.
- `getAccessToken` diinjeksi dari auth module; klien tidak menyentuh library Google Sign-In.
- Bila respons `401`: panggil `getAccessToken(true)` sekali lalu ulangi request; bila masih 401, lempar `DriveApiError` dengan pesan sesi berakhir.
- Timeout per request (mis. 20 detik) dengan `AbortController`; error jaringan dipetakan ke pesan koneksi.
- Folder id di-cache di memori per sesi. Bila operasi mengembalikan 404 (folder dihapus pengguna), cache dibersihkan dan folder dicari/dibuat ulang sekali.
- Upload memakai multipart manual (JSON teks, ukuran backup kecil) agar tidak bergantung pada dukungan `FormData` multipart/related di React Native.
- Pruning 10 backup dijalankan setelah upload berhasil; kegagalan list/delete tidak membatalkan upload dan tidak melempar error ke pengguna.

### 6.3 Auth native (`google-auth.ts`)

- `available`: `Platform.OS !== 'web'` dan client ID yang dibutuhkan tersedia (`webClientId`; `iosClientId` untuk iOS).
- `configure()` idempoten, memakai `scopes: [DRIVE_FILE_SCOPE]`, tanpa `offlineAccess` (tidak ada server).
- `connect()`: `hasPlayServices({ showPlayServicesUpdateDialog: true })` → `signIn()` → bila `cancelled` kembalikan `null` → pastikan scope Drive → kembalikan `{ email, name }`.
- `restoreSession()`: `signInSilently()`; `noSavedCredentialFound` berarti belum terhubung (bukan error). Bila scope Drive belum ada, akun tetap ditampilkan; saat aksi backup/restore, minta scope lewat `addScopes` (atau minta hubungkan ulang bila ditolak).
- `getAccessToken(force)`: `getTokens()`; saat `force`, bersihkan token cache (`clearCachedAccessToken` di Android bila ada) lalu ambil ulang.
- `disconnect()`: `signOut()`, bersihkan token cache di memori.
- Token hanya hidup di memori proses; tidak ditulis ke SQLite/AsyncStorage dan tidak pernah di-log.
- Error umum dipetakan: Play Services tidak tersedia, `DEVELOPER_ERROR` (konfigurasi SHA-1/package), izin ditolak, jaringan.

### 6.4 Stub web (`google-auth.web.ts`)

- Mengekspor API yang sama dengan `google-auth.ts`.
- `available: false`; seluruh aksi melempar error "Backup Google Drive tersedia di aplikasi Android/iOS."
- Tujuan: `expo export --platform web` dan `test/ui-verify.cjs` tetap berjalan tanpa mengevaluasi TurboModule native.

### 6.5 Hook (`useGoogleDriveBackup.ts`)

State:

- `available`, `configured`
- `account: { email, name } | null`
- `backups: DriveBackupFile[]`
- `loading` (pemulihan sesi awal / memuat daftar)
- `error: string | null`
- `busy: 'connect' | 'backup' | 'list' | 'restore' | 'disconnect' | null`

Aksi:

- `connect()`, `disconnect()`
- `backupNow()`: export payload → ensure folder → upload → refresh daftar → prune → notifikasi
- `loadBackups()`: muat daftar untuk sheet
- `restoreBackup(file)`: download → `backupService.restore` → kembalikan `RestoreCounts`
- Mencegah aksi ganda selama `busy`; error diteruskan ke UI lewat `errorMessage`.

Saat mount: bila `available`, coba `restoreSession()`; bila ada akun, muat daftar backup. Kegagalan pemulihan sesi tidak menampilkan alert; pengguna cukup menekan "Hubungkan".

### 6.6 UI (`ExportScreen.tsx` + `DriveBackupSheet.tsx`)

Section baru ditempatkan setelah grup "Backup JSON" dan sebelum kartu restore lokal:

**Belum dikonfigurasi (native tanpa client ID)**

- `ListRow` non-aktif: "Backup Google Drive", subtitle "Belum dikonfigurasi di build ini."

**Belum terhubung**

- `ListRow` ikon `cloud`: "Hubungkan Google Drive", subtitle "Backup manual ke folder Money Tracker. Akses hanya file yang dibuat aplikasi.", trailing `Button` "Hubungkan".
- Caption kecil: penjelasan scope `drive.file`.

**Sudah terhubung**

- `ListRow` ikon `user`: email akun, subtitle "Terhubung ke Google Drive", trailing `Button` ghost `textTone="danger"` "Putuskan".
- `ListRow` ikon `upload-cloud`: "Backup sekarang", subtitle `Terakhir: <tanggal>` atau "Belum ada backup di Drive.", trailing `Button` "Backup" (loading saat proses).
- `ListRow` ikon `download-cloud`: "Pulihkan dari Drive", subtitle "Pilih backup dari folder Money Tracker.", trailing `Button` secondary "Pilih backup" → membuka `DriveBackupSheet`.

**`DriveBackupSheet`** (memakai `Sheet`):

- Loading: `LoadingState` "Memuat backup...".
- Error: `ErrorState` dengan tombol "Coba lagi".
- Kosong: `EmptyState` "Belum ada backup" + hint.
- Berisi: `ListGroup` baris backup (tanggal/jam, nama file, ukuran) dengan tombol `Restore` `sm`.
- Tap Restore → `confirmAction` destruktif ("Semua data di perangkat akan diganti dengan isi backup dari Google Drive...") → sheet ditutup → proses restore → `notify` ringkasan.
- Bila user membatalkan konfirmasi, sheet tetap terbuka.

Kepatuhan desain: hanya memakai komponen `src/ui` yang ada, token warna yang ada, tanpa shadow baru, tombol minimal 44px, ikon Feather, teks Bahasa Indonesia ringkas sesuai `DESIGN.md`.

### 6.7 Pemetaan error ke pengguna

| Kondisi | Pesan |
| --- | --- |
| Jaringan gagal/timeout | "Tidak dapat terhubung ke Google Drive. Periksa koneksi internet." |
| 401 setelah retry | "Sesi Google berakhir. Putuskan lalu hubungkan ulang akun." |
| 403 izin kurang | "Izin Google Drive belum diberikan. Putuskan lalu hubungkan ulang akun." |
| 404 file backup | "File backup tidak ditemukan di Google Drive." |
| 429 / 5xx | "Google Drive sedang sibuk. Coba lagi beberapa saat." |
| Play Services tidak tersedia | "Google Play Services tidak tersedia di perangkat ini." |
| `DEVELOPER_ERROR` | "Konfigurasi Google Sign-In tidak cocok. Periksa package dan SHA-1 aplikasi." |
| File backup tidak valid | Pesan dari `backupService.restore` (format/versi/struktur) |

## 7. Edge case

- **Folder dihapus pengguna**: folder dibuat ulang saat backup berikutnya; daftar backup kosong.
- **Backup dari perangkat lain** (akun & aplikasi sama): file di folder yang sama tetap terlihat karena dibuat oleh aplikasi yang sama.
- **Token kedaluwarsa (~1 jam)**: retry otomatis sekali lewat `getAccessToken(true)`.
- **Pengguna menolak scope Drive**: fitur tidak dilanjutkan dan pesan izin ditampilkan.
- **Sign-in dibatalkan**: tidak ada alert; state tetap belum terhubung.
- **Offline**: aksi gagal dengan pesan koneksi; data lokal tidak berubah.
- **Restore gagal validasi**: transaksi database tidak berjalan; data lama tetap utuh.
- **Pruning gagal**: backup baru tetap tersimpan; daftar tetap dimuat ulang.
- **Web**: section Google Drive tidak tampil; build web tetap lulus.
- **Build tanpa env client ID**: fitur tampil sebagai belum dikonfigurasi, aplikasi tetap berjalan normal.

## 8. Testing dan verifikasi

Unit test (node, tanpa emulator):

- `src/lib/__tests__/drive.test.ts`: nama file, escape query, query folder/daftar, URL, metadata upload, body multipart, seleksi pruning (lebih dari 10, tepat 10, kurang dari 10, urutan `modifiedTime`), format ukuran/waktu, pemetaan error HTTP.
- `src/features/export/__tests__/google-drive-client.test.ts`: folder ditemukan/dibuat, list + urutan, upload multipart (URL, header, body), download `alt=media`, delete + 404, retry 401 sekali lalu gagal, timeout/error jaringan.

Verifikasi otomatis:

1. `npm run typecheck`
2. `npm run lint`
3. `npm test`
4. `npx expo export --platform web --output-dir .web-build` lalu `node test/ui-verify.cjs` untuk memastikan layar Ekspor tetap lolos di web.

Verifikasi native manual (setelah client ID/SHA-1 disiapkan):

1. Build ulang Android; buka Ekspor & cadangan → Hubungkan → consent `drive.file` → akun tampil.
2. Backup pertama → file muncul di folder `Money Tracker` di Drive dan di daftar aplikasi.
3. Restore backup tersebut → konfirmasi → data dan saldo kembali sesuai, notifikasi jumlah data tampil.
4. Buat 11 backup → hanya 10 terbaru tersisa di Drive dan di daftar.
5. Putuskan akun → state kembali belum terhubung; hubungkan ulang → daftar backup muncul.
6. Uji batal sign-in, offline, dan folder dihapus manual di Drive.
7. Cek mode terang/gelap dan ukuran tap target.

## 9. Fase pengerjaan

- [ ] **Fase 1: Dependency & konfigurasi** — `package.json`, `app.config.js`, dokumentasi env/Google Cloud.
- [ ] **Fase 2: Helper murni & test** — `src/lib/drive.ts`, `src/lib/__tests__/drive.test.ts`.
- [ ] **Fase 3: Auth & klien Drive** — `google-auth.*`, `google-drive-client.ts`, test klien.
- [ ] **Fase 4: Hook & UI** — `useGoogleDriveBackup.ts`, `DriveBackupSheet.tsx`, section di `ExportScreen.tsx`.
- [ ] **Fase 5: Dokumentasi & verifikasi** — `README.md`, `DESIGN.md`, `npm run verify`, export web + `ui-verify`.

## 10. Risiko dan mitigasi

| Risiko | Mitigasi |
| --- | --- |
| Google Sign-In SDK legacy di Android (gratis) suatu saat deprecated | Isolasi seluruh auth di `google-auth.ts`; upgrade ke `react-native-nitro-google-signin` nanti hanya menyentuh satu modul |
| `DEVELOPER_ERROR` / SHA-1 salah | Dokumentasi setup rinci + pesan error spesifik + uji debug & rilis |
| Native module terbawa ke bundel web dan crash | Stub `google-auth.web.ts` lewat resolusi platform Metro |
| Token kedaluwarsa saat backup/restore | Retry 401 sekali dengan token paksa baru |
| File di luar aplikasi tidak terlihat | Sesuai `drive.file`; folder dibuat aplikasi sehingga selalu terlihat |
| Backup menumpuk di Drive | Pruning otomatis 10 terbaru |
| Client ID belum diisi | Fitur tampil sebagai belum dikonfigurasi; build lain tidak terganggu |

## 11. Hal yang perlu disiapkan sebelum uji native

- Google Cloud project dengan Drive API aktif dan OAuth consent screen berisi scope `drive.file`.
- OAuth client ID tipe **Web application** (`GOOGLE_WEB_CLIENT_ID`).
- OAuth client ID tipe **Android** untuk package `com.bunny.moneytracker` dengan SHA-1 keystore debug dan keystore build rilis/EAS.
- Opsional untuk iOS: client ID iOS (`GOOGLE_IOS_CLIENT_ID`) dan bundle ID.

Implementasi kode dapat dikerjakan tanpa nilai client ID tersebut; fitur akan berstatus "belum dikonfigurasi" sampai env diisi.
