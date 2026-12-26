# Money Tracker

Aplikasi **personal money tracker** berbasis mobile, **100% offline / local-first**: semua data disimpan di perangkat lewat SQLite, tanpa backend. Mencatat transaksi, memantau kesehatan keuangan, utang-piutang, target tabungan, dan transfer antar akun. Semua nilai dalam **Rupiah (IDR)**, dibangun dengan Expo SDK 54.

> Dokumen ini adalah *context document* untuk AI coding agent dan developer. Baca `docs/REFACTOR_PLAN.md` untuk keputusan arsitektur v2.

---

## Status Proyek

- **Versi:** 2.1.0
- **Package / App ID:** `com.bunny.moneytracker`
- **Build:** EAS Build, distribusi internal arm64-v8a APK
- **Database:** `moneytracker-v2.db` (skema v7). Data versi lama tidak dimigrasi; ini keputusan yang disetujui saat refactor.

---

## Tech Stack

| Lapisan | Teknologi |
| --- | --- |
| Framework | Expo SDK 54, React Native 0.81, React 19 |
| Bahasa | TypeScript strict |
| Navigation | Expo Router 6 (file-based) |
| Styling | NativeWind v4 (Tailwind) dengan token Kobalt |
| Database | `expo-sqlite` (WAL, foreign keys) |
| Charts | `react-native-gifted-charts`, `react-native-svg` |
| Icons | `@expo/vector-icons` (Feather) |
| Berkas | `expo-file-system` (File API baru), `expo-print`, `expo-sharing`, `expo-document-picker` |
| Google Drive | `@react-native-google-signin/google-signin` + REST Drive API (`drive.file`) |
| OTA | `expo-updates` |

---

## Arsitektur

Arah dependensi: `app -> features -> data/ui/lib -> db`. Tidak ada impor balik.

```
app/                    route tipis, hanya komposisi layar
src/
  db/                   schema.ts (DDL + seed), types.ts, client.ts (init)
  data/
    repositories/       query per tabel, tanpa React
    services/           operasi atomik lintas tabel (transaksi, utang, backup)
    provider.ts         createServices(db)
    services-context.tsx, AppServicesProvider.tsx, hooks.ts
  features/             layar per fitur + sheet/komponen lokal
  lib/                  logika murni: money, date, calculations, breakdown, ledger
  ui/                   design system: AppText, Button, Input, Card, Screen, Sheet, dll
```

**Lapisan data.** Repository dibuat sekali per koneksi database lewat `ServicesProvider`, bukan di setiap render. Ini memperbaiki render loop lama di `useFocusEffect`. Setiap operasi yang mengubah saldo berjalan di dalam `db.withTransactionAsync`.

**Saldo.** Sumber kebenaran adalah `ledger_entries`. Saldo akun = `opening_balance + SUM(delta)`. Transfer menulis dua entri (keluar dan masuk) dalam satu transaksi database. Menghapus transaksi otomatis mengembalikan saldo.

**Utang.** Pembayaran menulis transaksi, entri ledger, dan baris `debt_payments` sekaligus. Undo menghapus ketiganya dan menghitung ulang status lunas.

---

## Data Model (SQLite, skema v7)

| Tabel | Isi |
| --- | --- |
| `accounts` | Nama, jenis (`cash`, `bank`, `ewallet`, `investment`), saldo awal, warna, ikut net worth |
| `categories` | Kategori pemasukan/pengeluaran, bucket `needs`/`wants`, `system_key` untuk kategori sistem |
| `transactions` | `kind` (`income`, `expense`, `transfer`, `adjustment`), tanggal, kategori, bucket, catatan, relasi `debt_id` |
| `ledger_entries` | `transaction_id`, `account_id`, `delta` bertanda. Index per akun dan transaksi |
| `debts` | Arah (`owed_by_me`, `owed_to_me`), pokok, bucket, jatuh tempo, status lunas |
| `debt_payments` | Pembayaran per utang, terhubung ke transaksi |
| `savings_targets` | Nama, target, terkumpul, tanggal, jenis |

Kategori sistem (`bunga_bank`, `purifikasi_bunga`) tetap mengubah saldo, tetapi dikecualikan dari pemasukan/pengeluaran, health score, chart, dan PDF.

---

## Aturan Bisnis

Implementasi di `src/lib/calculations.ts` dan `src/lib/breakdown.ts`.

| Metrik | Formula | Status |
| --- | --- | --- |
| Savings Rate | `(income - expense) / income * 100` | Baik >= 20, Waspada 10-19, Kritis < 10 |
| Emergency Runway | `liquid / pengeluaran bulan ini` | Baik >= 6 bulan, Waspada 3-5, Kritis < 3 |
| Debt Service Ratio | `pembayaran utang bulan ini / income * 100` | Baik <= 30, Waspada 31-40, Kritis > 40 |
| Overall Health | gabungan tiga metrik | Kritis jika DSR > 40 atau runway < 1 bulan |

Transfer tidak dihitung sebagai pemasukan/pengeluaran. Breakdown memakai `category_id`, lalu nama kategori untuk transaksi lama, lalu bucket untuk pembayaran utang.

---

## UI/UX

Arah visual **Kobalt Command Center**: kanvas porselen dingin, tinta navy, aksen kobalt elektrik, kartu "vault" gelap terbalik untuk angka utama, kontrol pill, dan daftar bergrup. Detail token dan pola layar ada di `DESIGN.md`.

- Bottom nav kustom 4 tab (Ringkasan, Transaksi, Akun, Lainnya) dengan tombol **Catat** di tengah menuju layar penuh `/record`.
- Nominal auto-format saat diketik (`10000` -> `10.000`) lewat `AmountInput`.
- Safe area lewat `Screen` (`edges`), keyboard lewat `keyboardAvoiding`.
- Semua data menampilkan state loading, kosong, dan error lewat `DataState`.
- Dark mode otomatis, keduanya diverifikasi.
- Tap target minimal 44px, input punya label aksesibel, ikon punya label.

---

## Fitur

| Fitur | Deskripsi |
| --- | --- |
| Ringkasan | Status keuangan, net worth, aksi cepat, arus kas, metrik kunci, donut pengeluaran |
| Catat | Layar penuh untuk pengeluaran, pemasukan, transfer dengan nominal auto-format |
| Transaksi | Bulan yang bisa digeser, pencarian, filter jenis/bucket/sub-kategori, detail + hapus |
| Akun | Multi-akun, ubah saldo lewat transaksi penyesuaian, transfer antar akun |
| Utang/Piutang | Pencatatan, pembayaran bertahap, riwayat, undo pembayaran |
| Target tabungan | Dana darurat, pembelian, investasi, tambah dana |
| Kategori | CRUD sub-kategori needs/wants |
| Ekspor | CSV transaksi, laporan PDF, backup JSON v5, backup/restore manual Google Drive, restore lokal |
| OTA | Splash dengan progress, dialog koneksi lambat, layar error |

---

## Pengembangan

```bash
npm install
npx expo start
npm run typecheck   # tsc --noEmit
npm run lint        # expo lint
npm test            # node --test (logika murni + integrasi SQLite in-memory)
npm run verify      # ketiganya
```

Test integrasi memakai `node:sqlite` lewat adapter di `test/`; tidak butuh emulator.

### Backup & Restore Google Drive (manual)

Fitur tersedia di layar **Ekspor & cadangan** (Android dan iOS native; web menyembunyikannya). Backup memakai format JSON v5 yang sama dengan backup lokal, disimpan sebagai riwayat bertimestamp di folder `Money Tracker` dengan scope `drive.file`. Sepuluh backup terbaru disimpan otomatis.

Persiapan sekali:

1. Aktifkan Google Drive API di Google Cloud project dan tambahkan scope `https://www.googleapis.com/auth/drive.file` di OAuth consent screen.
2. Buat OAuth client ID tipe **Web application** (dipakai semua platform) dan **Android** untuk package `com.bunny.moneytracker` (tambahkan SHA-1 debug dan rilis/EAS). Opsional iOS: client ID tipe iOS.
3. Salin `.env.example` ke `.env.local`, isi `GOOGLE_WEB_CLIENT_ID` dan (bila perlu) `GOOGLE_IOS_CLIENT_ID`, lalu rebuild aplikasi native. Untuk EAS Build, set variabel yang sama di environment build.
4. Tanpa client ID, bagian Google Drive tampil sebagai "Belum dikonfigurasi di build ini" dan fitur lain tetap berjalan.

Detail arsitektur dan edge case ada di `docs/GOOGLE_DRIVE_BACKUP_PLAN.md`.

### Verifikasi UI di browser

```bash
npx expo export --platform web --output-dir .web-build
node test/serve-web.cjs .web-build 8090
node test/ui-verify.cjs http://localhost:8090
```

Skrip ini menjalankan Chrome headless, menelusuri alur utama (akun, transfer, transaksi, filter, utang, target, kategori, ekspor), menyimpan screenshot, dan mencetak laporan PASS/FAIL. Memerlukan Chrome terpasang dan `expo-sqlite` web (sudah dikonfigurasi di `metro.config.js` dengan aset `.wasm` dan header COOP/COEP).

---

## Build & Deploy

```bash
eas build --profile preview --platform android
eas build --profile production --platform android
eas update --branch preview --message "Pesan"
```

---

## Batasan yang Diketahui

1. Belum ada notifikasi tagihan; fitur tagihan belum punya UI.
2. Kalkulator budget 50/30/20 belum diimplementasikan.
3. Foto struk belum dipakai UI.
4. Metrik dihitung dari bulan berjalan, bukan rata-rata tiga bulan.

---

## Changelog

### 2.1.0

- UI redesign Kobalt: palet porselen/navy/kobalt, kartu vault `HeroCard`, pill control, grouped list, `DESIGN.md` baru.
- Navigasi baru: bottom nav kustom 4 tab + tombol Catat di tengah; Utang, Target, Kategori, Ekspor pindah ke layar stack di bawah tab Lainnya.
- Layar penuh `/record` untuk pengeluaran, pemasukan, dan transfer; nominal auto-format (`10000` -> `10.000`) via `AmountInput`.
- Ringkasan menjadi command center dengan aksi cepat dan kartu arus kas; detail transaksi + hapus lewat sheet.
- Komponen baru: `AppTabBar`, `AmountInput`, `PageHeader`, `ListGroup`/`ListRow`, hook `useThemeColors`.
- Hapus `QuickAddSheet`, `TransferSheet`, `ToolsScreen`, dan rute tab `debts`/`tools`.

### 2.0.0

- Rewrite arsitektur: ledger double-entry, service domain atomik, repository lewat Context.
- Skema baru v7 dengan kategori terpisah, `debt_payments`, dan index.
- UI redesign Calm Ledger, komponen UI terpusat di `src/ui`.
- Backup JSON v5 menyertakan seluruh tabel dan relasi; restore atomik.
- Ekspor memakai API `expo-file-system` baru dan menunggu penulisan file.
- Test otomatis untuk logika murni dan integrasi SQLite.
- File template Expo yang tidak terpakai dihapus.

### 1.3.0 dan sebelumnya

Riwayat fitur lama (OTA splash, transfer, integrasi bills/debts) ada di riwayat git.
