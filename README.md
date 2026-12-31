# Money Tracker

Aplikasi **personal financial ERP** berbasis mobile, **100% offline / local-first**: semua data disimpan di perangkat lewat SQLite, tanpa backend. Core ledger transaksi, anggaran, jadwal rutin, neraca keuangan pribadi, analitik multi-bulan, utang-piutang, target tabungan, dan transfer antar akun. Semua nilai dalam **Rupiah (IDR)**, dibangun dengan Expo SDK 54.

> Dokumen ini adalah *context document* untuk AI coding agent dan developer. Baca `docs/REFACTOR_PLAN.md` untuk keputusan arsitektur v2.

---

## Status Proyek

- **Versi:** 2.4.0
- **Package / App ID:** `com.bunny.moneytracker`
- **Build:** EAS Build, distribusi internal arm64-v8a APK
- **Database:** `moneytracker-v2.db` (skema v8). Migrasi non-destruktif via `PRAGMA user_version`; data pengguna lama dipertahankan.

---

## Tech Stack

| Lapisan | Teknologi |
| --- | --- |
| Framework | Expo SDK 54, React Native 0.81, React 19 |
| Bahasa | TypeScript strict |
| Navigation | Expo Router 6 (file-based) |
| Styling | NativeWind v4 (Tailwind, `inlineRem: 16`) dengan token Minimalist Glass · Cobalt |
| Database | `expo-sqlite` (WAL, foreign keys) |
| Charts | `react-native-gifted-charts`, `react-native-svg` |
| Icons | `@expo/vector-icons` (Feather) |
| Animasi & haptics | `react-native-reanimated` + `react-native-worklets`, `expo-haptics` |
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

## Data Model (SQLite, skema v8)

| Tabel | Isi |
| --- | --- |
| `accounts` | Nama, jenis (`cash`, `bank`, `ewallet`, `investment`), saldo awal, warna, ikut net worth |
| `categories` | Kategori pemasukan/pengeluaran, bucket `needs`/`wants`, `system_key` untuk kategori sistem |
| `transactions` | `kind` (`income`, `expense`, `transfer`, `adjustment`), tanggal, kategori, bucket, catatan, relasi `debt_id` |
| `ledger_entries` | `transaction_id`, `account_id`, `delta` bertanda. Index per akun dan transaksi |
| `debts` | Arah (`owed_by_me`, `owed_to_me`), pokok, bucket, jatuh tempo, status lunas |
| `debt_payments` | Pembayaran per utang, terhubung ke transaksi |
| `savings_targets` | Nama, target, terkumpul, tanggal, jenis |
| `budgets` | Pagu per bulan/tahun untuk `category_id` atau grup `needs`/`wants` |
| `recurring_rules` | Jadwal rutin: nama, jenis, nominal, kategori, akun, frekuensi (`weekly`/`monthly`), jatuh tempo berikutnya, `due_day`, status aktif |

Migrasi v7 -> v8 hanya menambah tabel dan index baru (`CREATE TABLE IF NOT EXISTS`) tanpa `DROP TABLE`; kolom lama yang hilang ditambahkan via `ALTER TABLE ADD COLUMN`.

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

### ERP: Planning & Controlling

| Modul | Implementasi |
| --- | --- |
| Anggaran | `src/lib/budgeting.ts` + `src/data/services/budgets.ts`. Realisasi aktual vs pagu, persen pemakaian, sisa/defisit, status Aman (<80%), Waspada (>=80%), Over-budget (>100%) |
| Jadwal rutin | `src/lib/recurring.ts` + `src/data/services/recurring.ts`. `nextDueDate` menjaga tanggal jangkar (31 Jan -> 28 Feb -> 31 Mar), deteksi jatuh tempo <=7 hari (termasuk utang), 1-tap `recordNow` yang mencatat transaksi dan memajukan tanggal |
| Neraca | `src/data/services/reports.ts`. Aset = likuid + investasi + piutang; liabilitas = sisa utang; ekuitas = total aset - total liabilitas; filter per bulan |
| Analitik & proyeksi | `src/lib/analytics.ts`. Tren 6 bulan (MoM), proyeksi saldo likuid akhir bulan = saldo likuid + pemasukan rutin tersisa - rata-rata pengeluaran harian x sisa hari - pengeluaran rutin tersisa |

---

## UI/UX

Arah visual **Minimalist Glass · Cobalt**: kanvas porselen dingin, kartu bersih ber-hairline, aksen utama kobalt, dan glass halus (blur) hanya pada hero, tab bar mengambang, action bar, dan sheet. Emerald/amber/rose dipakai untuk makna status. Detail token dan pola layar ada di `DESIGN.md`.

- Bottom nav kustom 4 tab (Beranda, Ledger, Planning, Laporan) dengan tombol **Catat** di tengah menuju layar penuh `/record`.
- Nominal auto-format saat diketik (`10000` -> `10.000`) lewat `AmountInput`.
- Safe area lewat `Screen` (`edges`), keyboard lewat `keyboardAvoiding`; aksi utama memakai `BottomActionBar` / `Screen footer` / `Sheet footer` di thumb zone; footer sticky mengikuti keyboard tanpa padding ganda.
- Semua data menampilkan state loading, kosong, dan error lewat `DataState`.
- Dark mode otomatis, keduanya diverifikasi.
- Tap target minimal 44px, input punya label aksesibel, ikon punya label.
- Micro-interaction: `PressableScale` + haptics (`expo-haptics`), transisi `SegmentedControl`/`ProgressBar`/tab bar, semua menghormati reduced motion.

---

## Fitur

| Fitur | Deskripsi |
| --- | --- |
| Beranda | Ringkasan eksekutif: kekayaan bersih, arus kas + proyeksi saldo likuid akhir bulan, skor kesehatan dengan delta MoM, alert jatuh tempo 7 hari dengan tombol Catat 1-tap, status anggaran, donut pengeluaran |
| Ledger | Buku besar per tanggal yang padat, pencarian cepat, filter jenis/kelompok/kategori, ringkasan masuk/keluar, detail + hapus |
| Planning | Hub terpadu: Anggaran, Jadwal rutin, Target tabungan, Utang & piutang, Akun, Kategori |
| Anggaran | Pagu per kelompok/kategori per bulan, progress bar, persentase, sisa/defisit, badge Aman/Waspada/Over-budget |
| Jadwal rutin | Aturan bulanan/mingguan, toggle aktif, tombol "Catat sekarang" 1-tap, jatuh tempo berikutnya maju otomatis |
| Laporan | Neraca (Aset likuid/investasi/piutang, Liabilitas, Ekuitas), tren 6 bulan, analisis kebutuhan vs keinginan, filter bulan, tautan ekspor |
| Catat | Layar penuh untuk pengeluaran, pemasukan, transfer dengan nominal auto-format, dukungan prefill parameter, sakelar non-halal |
| Akun | Multi-akun, ubah saldo lewat transaksi penyesuaian, transfer antar akun |
| Utang/Piutang | Pencatatan, pembayaran bertahap, riwayat, undo pembayaran, deep link bayar dari Beranda |
| Target tabungan | Dana darurat, pembelian, investasi, tambah dana |
| Kategori | CRUD sub-kategori needs/wants |
| Ekspor | CSV transaksi, laporan PDF, backup JSON v6 (kompatibel restore v5), backup/restore manual Google Drive, restore lokal |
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

Fitur tersedia di layar **Ekspor & cadangan** (Android dan iOS native; web menyembunyikannya). Backup memakai format JSON v6 yang sama dengan backup lokal (restore tetap menerima v5), disimpan sebagai riwayat bertimestamp di folder `Money Tracker` dengan scope `drive.file`. Sepuluh backup terbaru disimpan otomatis.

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

1. Pengingat jatuh tempo hanya in-app (alert Beranda/Planning); belum ada notifikasi lokal OS.
2. Kalkulator budget 50/30/20 belum diimplementasikan.
3. Foto struk belum dipakai UI.
4. Metrik kesehatan memakai bulan berjalan; tren MoM tersedia untuk 6 bulan, belum rata-rata bergerak.

---

## Changelog

### 2.4.0

- **Refine UI — 6 prinsip desain** (cakupan semua layar):
  - **Visual hierarchy**: satu `display` per layar hanya di `HeroCard`; angka di dalam kartu memakai `headline`; `SectionHeader` memakai `overline`; hierarki hero (eyebrow → angka → divider → baris pendukung) konsisten.
  - **Spacing system 4pt**: token `spacing` (`xxs`–`xxxl`) + `layout` (`gutter`, `cardPad`, `sectionGap`, `stackGap`, `rowMinHeight`, `tapMin`, `bottomInset.tabBar/fab/form`); semua padding bawah hardcoded di layar diganti token; `Card`/`ListRow`/`Screen` memakai `p-card`, `min-h-row`, `gutter`.
  - **Type scale bernama**: `display`, `title`, `headline`, `subtitle`, `body`, `caption`, `label`, `overline` di `tailwind.config.js` + `typeScale` di `tokens.ts`; hapus `text-[15px]`/`text-2xl` mentah. Warna teks `AppText` lewat `useThemeColors()` (tone tidak lagi bergantung urutan CSS di web).
  - **Semantic color**: token `scrim`, `track`, `focus`, `heroHighlight`, `heroHighlightSoft` + alias `income`/`expense`/`transfer`; hapus `rgba()`/`bg-black/50` hardcoded.
  - **Thumb zone**: `BottomActionBar` (glass sticky + safe-area) dan `Screen footer` / `Sheet footer` untuk aksi utama; FAB menghormati safe-area; form (akun, utang, jadwal rutin, target) dan sheet (anggaran, kategori, bayar utang, filter, bulan, tambah dana) memakai footer sticky.
  - **Micro-interaction**: `PressableScale` (active scale + opacity + haptic), `motion.ts` (durasi/spring/pressScale + `useMotionReduced`), `SegmentedControl` dengan indikator beranimasi, `ProgressBar`/`TrendChart`/`DataState`/tab bar beranimasi, haptic light/selection/success/warning lewat `src/lib/haptics.ts` (no-op di web).
- Komponen baru: `PressableScale`, `BottomActionBar`, `QuickAction`, `FilterChip`, `src/ui/motion.ts`, `src/lib/haptics.ts`.
- Tambah dependency `expo-haptics` (modul native; perlu rebuild dev/EAS build).
- `test/ui-verify.cjs`: navigasi `clickHref` menunggu `location.pathname` berubah dan mendukung rute tanpa anchor (`/accounts`); pemeriksaan Laporan dibuat case-insensitive untuk `SectionHeader` uppercase.
- `DESIGN.md`: token warna baru, type scale 8 langkah, spacing 4pt + `layout.bottomInset`, aturan thumb zone, motion/haptics, dan panduan `Animated` + NativeWind.

### 2.4.2

- Fix border & keyboard layout:
  - `BottomActionBar`: `rounded-t-sheet` + `border-t` saja, `KeyboardStickyView` agar menempel keyboard, padding bawah 12 saat keyboard terbuka dan `insets.bottom` saat tertutup; footer kini pemilik safe-area bawah.
  - `Screen`: buang edge `'bottom'` saat `footer` ada; layar scroll `keyboardAvoiding` selalu memakai `KeyboardAwareScrollView` (extra space 88 saat ada footer) tanpa KAV pembungkus body (menghilangkan double padding); KAV hanya untuk layar non-scroll.
  - `RecordScreen`: hapus `KeyboardShell` pembungkus body, `SafeAreaView edges={['top']}`, scroll extra space 88.
  - `Sheet`: padding bawah panel/footer mengikuti `useKeyboardState` (12 saat keyboard terbuka) agar tidak menambah inset navigation bar di atas keyboard.
  - `GlassSurface`: prop `borderClass` (default `border`).

### 2.4.1

- Fix UI Android rusak setelah 2.4.0: `cssInterop` pada komponen Reanimated (`src/ui/animated.ts`) membuat NativeWind melebur `className` ke objek `style` yang sama dengan animated style; Reanimated lalu menganggap seluruh objek sebagai animated style dan membuang semua style CSS. `src/ui/animated.ts` dihapus; `PressableScale`/`Fab` kembali ke `Pressable` NativeWind (feedback `active:opacity-80` + `active:scale-[…]`), dan `Animated.View` di `AppTabBar`/`SegmentedControl`/`ProgressBar`/`DataState` hanya memakai style inline tanpa `className`.
- Tambah test guard `src/ui/__tests__/animated-guard.test.ts` (menolak `cssInterop` dan `className` pada elemen `Animated.*`).

### 2.3.1

- Keyboard: integrasi `react-native-keyboard-controller` (`KeyboardProvider` + `KeyboardAwareScrollView`/`KeyboardAvoidingView`) agar input terdorong di atas keyboard pada iOS dan Android edge-to-edge; fallback RN di web. Modul native, perlu rebuild dev/EAS build.
- Perbaikan layout layar Akun: header dobel dihapus, `HeroCard` dirapikan, nama akun dan saldo tidak turun baris.
- Tombol `ghost` (Batal, Hapus akun, dll.) kini punya latar `surfaceAlt` dan label `accent`/`danger` yang terlihat.
- Baris switch "Hitung dalam net worth" diberi border hairline.

### 2.3.0

- Perbaikan konsistensi NativeWind native vs web: `inlineRem: 16` di Metro, hapus kelas arbitrary, warna lewat `useThemeColors()`.
- Perbaikan keyboard: `Screen`/`Sheet`/`RecordScreen` memakai `KeyboardAvoidingView` dengan offset header; Android `softwareKeyboardLayoutMode: "resize"`.
- Perbaikan performa: reload fokus tidak lagi menampilkan spinner penuh atau memicu query ganda.
- Perbaikan bug: deep link `?pay=` utang tidak membuka ulang sheet; Catat jatuh tempo dari Beranda memakai tanggal hari ini; jadwal rutin yang jatuh tempo hari ini ikut proyeksi; tren Laporan mengikuti bulan terpilih; total anggaran tidak dobel hitung; edit jadwal yang tidak ada menampilkan pesan.
- Redesign **Minimalist Glass · Cobalt**: palet kobalt + glass `GlassSurface`, `HeroCard` gradien kobalt, tab bar mengambang glass, `TrendChart` dengan label bulan sejajar, `DonutChart` konsisten.
- Tambah dependency `expo-blur` (modul native; perlu rebuild dev/EAS build).

### 2.2.0

- Upgrade ke Personal Financial ERP: skema v8 dengan tabel `budgets` dan `recurring_rules`, migrasi non-destruktif via `PRAGMA user_version` (tanpa `DROP TABLE`).
- Modul Anggaran: pagu per kelompok/kategori per bulan, realisasi real-time, persen pemakaian, sisa/defisit, status Aman/Waspada/Over-budget.
- Modul Jadwal Rutin: aturan bulanan/mingguan, deteksi jatuh tempo <=7 hari, tombol Catat 1-tap yang mencatat transaksi dan memajukan tanggal jatuh tempo.
- Neraca keuangan pribadi: Aset (Likuid, Investasi, Piutang), Liabilitas, Ekuitas, filter per bulan.
- Analitik multi-bulan: tren 6 bulan (MoM), proyeksi saldo likuid akhir bulan, analisis kebutuhan vs keinginan.
- Backup JSON v6 menyertakan anggaran dan jadwal rutin; restore tetap menerima backup v5.
- Redesign Executive Minimalist: token netral hangat/slate, emerald/amber/rose, progress bar tipis, micro-badge, `StatTile`, `BudgetBar`, `TrendChart`; `DESIGN.md` diperbarui.
- Navigasi baru: Beranda, Ledger, Catat, Planning, Laporan; Akun pindah ke `/accounts`; rute baru `/budgets`, `/recurring`, `/recurring/create`.
- Beranda ringkasan eksekutif: kekayaan bersih, arus kas + proyeksi, skor kesehatan MoM, alert jatuh tempo, status anggaran.
- Ledger: tampilan buku besar per tanggal dengan pencarian cepat dan filter.
- `/record` mendukung prefill parameter (`mode`, `categoryId`, `accountId`, `amount`, `note`); sakelar non-halal dipertahankan.
- Test baru: migrasi v7->v8, budgeting, recurring, analitik/forecast, balance sheet, backup v5/v6.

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
