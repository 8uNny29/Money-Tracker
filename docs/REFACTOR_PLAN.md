# Money Tracker v2: Rencana Refactor

Status: disetujui. Dokumen ini adalah acuan kerja. Setiap fase mengacu ke bagian di sini.

## 1. Keputusan yang sudah dikonfirmasi

| Topik | Keputusan |
| --- | --- |
| Cakupan | Full rewrite arsitektur |
| Database | Redesign skema total |
| Data pengguna lama | Hapus dan buat ulang (breaking, tanpa konverter) |
| Lapisan data | Context + service domain (tanpa dependency state baru) |
| Saldo | Double-entry ledger; saldo = opening balance + jumlah delta entri |
| UI | Redesign penuh, arah **Calm Ledger** |
| Fitur | Pertahankan fitur yang ada (tanpa tagihan rutin, tanpa kalkulator budget, tanpa foto struk) |
| Test | `node --test` + type stripping, tanpa dependency baru |
| Antislop | Mode DURING |
| Bersih-bersih | Hapus file template Expo, rapikan lokasi file |

## 2. Tujuan

1. Satu sumber kebenaran untuk mutasi saldo: ledger, bukan kolom `balance` yang di-update manual di banyak tempat.
2. Service domain atomik untuk operasi multi-tabel (transfer, bayar utang, restore).
3. Repository stabil (dibuat sekali per koneksi DB), memperbaiki render loop `useFocusEffect`.
4. UI konsisten lewat design system kecil, bukan kelas Tailwind yang disalin di 20 file.
5. Logika murni (uang, tanggal, kalkulasi, breakdown, backup) teruji tanpa emulator.
6. Kode mati dan duplikasi dihapus.

## 3. Non-tujuan

- Tidak menambah fitur baru (tagihan, kalkulator, foto struk, notifikasi).
- Tidak menambah dependency runtime baru.
- Tidak mendukung restore backup format lama. Backup baru berformat v5.
- Tidak menyentuh konfigurasi EAS/Android selain versi aplikasi.

## 4. Arsitektur target

```
app/                          # route tipis, hanya komposisi
  _layout.tsx
  (tabs)/_layout.tsx
  (tabs)/index.tsx
  (tabs)/transactions.tsx
  (tabs)/accounts.tsx
  (tabs)/debts.tsx
  (tabs)/tools.tsx
  accounts/create.tsx
  accounts/edit.tsx
  debts/create.tsx
  targets.tsx
  targets/create.tsx
  categories.tsx
  export.tsx

src/
  app/
    providers.tsx             # ServicesProvider (satu instance per koneksi DB)
  db/
    schema.ts                 # DDL + seed
    types.ts                  # tipe domain
    client.ts                 # open + init + migrasi destruktif v7
  data/
    repositories/             # query per tabel, tanpa state React
      accounts.ts
      categories.ts
      transactions.ts
      debts.ts
      targets.ts
      dashboard.ts
    services/
      index.ts                # createServices(db)
      transactions.ts         # catat income/expense/adjustment/transfer
      debts.ts                # bayar/undo pembayaran, atomik
      backup.ts               # export/restore/CSV/PDF data
      errors.ts               # DomainError
  features/
    accounts/                 # AccountsScreen, AccountFormScreen, TransferSheet
    categories/               # CategoriesScreen
    dashboard/                # DashboardScreen + komponen
    debts/                    # DebtsScreen, DebtFormScreen, PayDebtSheet
    export/                   # ExportScreen
    targets/                  # SavingsTargetsScreen, SavingsTargetFormScreen
    tools/                    # ToolsScreen
    transactions/             # TransactionsScreen, QuickAddSheet, FilterSheet
    updates/                  # splash OTA
  lib/
    money.ts                  # format IDR, parse nominal, tabular
    date.ts                   # ISO date, rentang bulan, format
    calculations.ts           # health score
    breakdown.ts              # bucket breakdown
    purification.ts           # kategori sistem non-halal
    uuid.ts
    __tests__/                # *.test.ts untuk lib murni
  ui/
    tokens.ts                 # warna, radius, spacing
    Text.tsx Button.tsx Input.tsx Card.tsx Screen.tsx
    SectionHeader.tsx SegmentedControl.tsx Sheet.tsx
    EmptyState.tsx DataState.tsx ProgressBar.tsx Badge.tsx
    AccountPicker.tsx CategoryPicker.tsx Fab.tsx
    confirm.ts                # helper Alert
    index.ts
```

Aturan dependensi: `app -> features -> data/ui/lib -> db`. Tidak ada impor balik. `lib` tidak mengimpor React atau DB.

## 5. Data model

`PRAGMA user_version = 7`. Saat init, tabel lama (`accounts`, `transactions`, `bills`, `debts`, `savings_targets`, `expense_categories`, `removed_default_categories`) dihapus, lalu skema baru dibuat. Data lama hilang permanen (keputusan pengguna).

### Tabel

- `accounts`: `id`, `name`, `type` (`cash|bank|ewallet|investment`), `opening_balance`, `color`, `include_in_net_worth`, `created_at`.
- `categories`: `id`, `name` (NOCASE), `kind` (`income|expense`), `bucket` (`needs|wants`, NULL untuk income), `system_key` (NULL atau `bunga_bank`/`purifikasi_bunga`), `sort_order`, `created_at`. Unik `(kind, name)`.
- `transactions`: `id`, `kind` (`income|expense|transfer|adjustment`), `occurred_on`, `category_id`, `bucket`, `note`, `debt_id`, `created_at`.
- `ledger_entries`: `id`, `transaction_id` (cascade), `account_id` (restrict), `delta` (signed, bukan nol). Index per akun dan per transaksi.
- `debts`: `id`, `person_name`, `direction` (`owed_by_me|owed_to_me`), `principal`, `bucket`, `due_on`, `note`, `settled_at`, `created_at`.
- `debt_payments`: `id`, `debt_id` (cascade), `transaction_id` (cascade), `amount`, `paid_on`, `created_at`.
- `savings_targets`: `id`, `name`, `target_amount`, `current_amount`, `target_on`, `category` (`emergency_fund|purchase|investment`), `created_at`.

### Aturan turunan

- Saldo akun = `opening_balance + SUM(ledger_entries.delta)`.
- Transfer: satu transaksi, dua entri (`-amount` dari sumber, `+amount` ke tujuan), ditolak bila saldo sumber kurang.
- Income: satu entri positif. Expense: satu entri negatif. Adjustment: satu entri bertanda.
- Hapus transaksi: cascade entri ledger, saldo otomatis kembali.
- Bayar utang: dalam satu `withTransactionAsync` buat transaksi + entri + baris `debt_payments`; `settled_at` diisi bila total bayar >= principal. Undo: hapus transaksi (cascade entri), hapus pembayaran, hitung ulang `settled_at`.
- Kategori sistem (`bunga_bank`, `purifikasi_bunga`) dikecualikan dari income/expense, health score, breakdown, dan PDF. Saldo tetap terpengaruh.
- Breakdown: `category_id` -> kategori; bila kosong dan `bucket` terisi (pembayaran utang) -> entri sintetis "Bayar Utang"; sisanya "Belum Terkategori".

### Seed

Kategori income: Gaji, Freelance, Bonus, Investasi, Bunga Bank (sistem), Lainnya. Kategori expense needs/wants sama seperti daftar sekarang, plus Purifikasi Bunga (sistem). Seed memakai id tetap.

## 6. Design system Calm Ledger

Dials: **ENERGY 1 / RHYTHM 2 / MOTION 1**.

- Kanvas hangat `#F7F5F0`, permukaan `#FFFFFF`, tinta `#17181A`, muted `#6B6F76`, garis `#E3DFD6`, aksen emerald `#0F766E`, danger `#B42318` hanya untuk bahaya. Dark: kanvas `#121312`, permukaan `#1A1B1A`, tinta `#F2F0EA`, garis `#2C2E2C`, aksen `#34A899`.
- Tipografi sistem, angka tabular untuk semua nominal. Tanpa huruf monospace dekoratif, tanpa label uppercase berjarak lebar.
- Kartu datar: border 1px, radius 12, tanpa shadow kecuali sheet.
- Motif identitas: hairline di bawah judul bagian (`SectionHeader`) dan angka tabular.
- Komponen wajib punya state loading, kosong, dan error lewat `DataState`.
- Tap target minimal 44px; fokus terlihat pada input; kontras teks memenuhi AA.

### Peta layar

| Layar | Isi |
| --- | --- |
| Dashboard | Health card, net worth + liquid, notice purifikasi, donut breakdown + bucket |
| Transactions | Month switcher, ringkasan, search + filter, list per tanggal, FAB |
| Accounts | Total, daftar akun, transfer, tambah akun |
| Debts | Ringkasan utang/piutang, filter, kartu utang + riwayat bayar |
| Targets | Progres target, tambah dana |
| Categories | Tab needs/wants, CRUD |
| Export | CSV, backup JSON v5, PDF, restore |
| Tools | Tautan ke targets, categories, export |

## 7. Fase kerja

### Fase 0: Fondasi (selesai)
- [x] `src/lib/*` murni + test `node --test`.
- [x] `src/db/schema.ts`, `types.ts`, `client.ts`.
- [x] `src/data/repositories/*`, `src/data/services/*`, `src/data/provider.ts` + `AppServicesProvider.tsx`.
- [x] `src/ui/*` dan token Tailwind Calm Ledger.
- [x] `package.json`: script `test`/`typecheck`/`verify`, hapus dependency tak terpakai.

### Fase 1: Fitur inti (selesai)
- [x] Dashboard + Transactions (QuickAdd, Filter, MonthSwitcher).
- [x] Accounts + AccountForm + Transfer.
- [x] Debts + DebtForm + PayDebt.
- [x] Targets + TargetForm + tambah dana.
- [x] Categories, Tools, Export.
- [x] Splash OTA pindah ke `src/features/updates` dengan state yang benar.

### Fase 2: Bersih-bersih (selesai)
- [x] Hapus `components/themed-*`, `parallax-scroll-view`, `hello-wave`, `haptic-tab`, `hooks/use-theme-color`, `constants/theme`, `src/theme/colors`, `src/components/*` lama.
- [x] Route Expo tetap ada, tetapi hanya re-export atau komposisi tipis.
- [x] README, `app.json`, `package.json` ke versi 2.0.0.
- [x] `graphify update .`.

### Penyimpangan dari rencana awal (disetujui saat pengerjaan)
- `src/app/providers.tsx` menjadi `src/data/provider.ts` + `src/data/AppServicesProvider.tsx`.
- Tambahan test integrasi `src/data/__tests__/services.test.ts` memakai `node:sqlite` (adapter di `test/`), karena logika ledger perlu diuji terhadap SQL nyata.
- Folder `src/db/repositories/` lama dihapus seluruhnya; repositori baru ada di `src/data/repositories/`.

## 8. Verifikasi

1. `npx tsc --noEmit` bersih.
2. `npm run lint` tanpa error (warning baru tidak diperbolehkan).
3. `npm test` lulus untuk seluruh logika murni.
4. Jalankan `npx expo start` dan uji alur: buat akun, income, expense, transfer, bayar utang + undo, target, kategori, export JSON, restore JSON, filter transaksi, mode gelap.
5. Cek saldo konsisten setelah hapus transaksi dan undo pembayaran.
6. Laporkan click-through per elemen sebagai bukti.

## 9. Risiko dan mitigasi

| Risiko | Mitigasi |
| --- | --- |
| Ledger salah tanda | Unit test service dengan DB palsu/in-memory + verifikasi saldo di UI |
| Restore menghilangkan relasi | Backup v5 menyertakan semua kolom; restore memakai urutan FK yang benar |
| UI rewrite melebar | Ikuti peta layar; tidak menambah fitur |
| Kehilangan data lama | Disetujui breaking; DB lama tidak dipakai lagi |
| Render loop berulang | Repository dibuat sekali di provider, hook fokus memakai dependency stabil |
