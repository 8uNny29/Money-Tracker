# Money Tracker

Aplikasi **personal money tracker** berbasis mobile, **100% offline / local-first**: semua data disimpan di device lewat SQLite, tanpa backend eksternal. Berisi fitur pencatatan transaksi, health score keuangan, tagihan, utang-piutang, target tabungan, transfer saldo antar akun, dan kalkulator budget.

Semua nilai moneter diformat dalam **Rupiah (IDR)**. Dikembangkan dengan Expo SDK 54.

> **Untuk pembaca:** README ini dirancang sebagai *context document* agar **AI coding agent & developer** cepat memahami proyek. **Bagian [BASE] bersifat stabil dan jangan diedit.** Saat proyek berubah, update **hanya** bagian [DINAMIS] dan tambahkan entri [Changelog] — blok inti tetap utuh.

---

## [BASE] Status Proyek

- **Version:** 1.3.0 — OTA Update Splash Screen
- **Package / App ID:** `com.bunny.moneytracker`
- **Build:** distribusi internal arm64-v8a APK (EAS Build)
- **Detail lengkap:** lihat [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md)

---

## [BASE] Tech Stack

| Lapisan | Teknologi |
| --- | --- |
| Framework | [Expo](https://docs.expo.dev/versions/v54.0.0/) SDK 54 · React Native 0.81 · React 19 |
| Bahasa | TypeScript (strict mode) |
| Navigation | Expo Router 6 (file-based routing) |
| Styling | NativeWind v4 (Tailwind CSS) |
| Database | `expo-sqlite` (WAL mode) |
| Charts | `react-native-gifted-charts` · `react-native-svg` |
| Icons | `@expo/vector-icons` (Feather) |
| Lainnya | `expo-print` & `expo-sharing` (export), `expo-linear-gradient`, `expo-file-system`, `expo-updates` (OTA) |

Referensi SDK: [Expo SDK v54 docs](https://docs.expo.dev/versions/v54.0.0/).

---

## [BASE] Arsitektur & Struktur Folder

Alur data: **SQLite → repository → feature screen**. Database diinisialisasi di `app/_layout.tsx` (`SQLiteProvider`); setiap feature pakai repository ber-API async.

```text
src/
├─ components/          # Reusable UI: Button, Input, Screen, ThemedText, charts/
│  └─ splash/           # OTA Update splash screen components
├─ db/
│  ├─ schema.ts         # SQL table definitions + TypeScript types
│  ├─ client.ts         # Init SQLite (PRAGMA WAL, foreign keys) + versioned migration
│  └─ repositories/     # 5 repo: account, transaction, bill, debt, savingsTarget
├─ features/            # Modul per fitur (dashboard, transactions, accounts, bills,
│   │                    #  debts, calculator, targets, export, tools)
└─ utils/
    ├─ formatters.ts    # Format currency (IDR), date
    ├─ calculations.ts  # Formula health score, budget allocation
    └─ uuid.ts

app/
├─ (tabs)/              # 6 tab: Dashboard, Transactions, Accounts, Bills, Debts, Tools
├─ accounts/ · bills/ · debts/ · targets/   # Create/edit modals
├─ calculator.tsx       # Budget calculator
├─ export.tsx           # Export CSV/JSON/PDF
└─ _layout.tsx          # UpdateSplashWrapper + SQLiteProvider + Stack navigation
```

---

## [BASE] Data Model (SQLite — 5 tabel)

Definisi lengkap + type di [`src/db/schema.ts`](./src/db/schema.ts).

| Tabel | Isi inti |
| --- | --- |
| `accounts` | Multi-rekening: `cash`, `bank`, `e-wallet`, `investment` · type, balance, color, flag net worth |
| `transactions` | Transaksi: `income`, `expense`, `transfer`, `adjustment` · amount, category, date, note, `accountId` FK, `toAccountId` FK (transfer), `billId` FK, `debtId` FK |
| `bills` | Tagihan rutin: `dueDate` (1—31), `frequency` monthly/yearly, `isPaid`, `lastPaidDate` |
| `debts` | Utang/piutang: `type` (`debt`/`receivable`), amount, dueDate, `isSettled`, `paidAmount` |
| `savings_targets` | Target tabungan: `category` (`emergency_fund`/`purchase`/`investment`), progress |

Relasi utama: `transactions.accountId` → `accounts.id`, `transactions.toAccountId` → `accounts.id` (untuk transfer), `transactions.billId` → `bills.id`, `transactions.debtId` → `debts.id`. Berkat `ON DELETE CASCADE` / `ON DELETE SET NULL` + SQLite foreign keys aktif.

---

## [BASE] Aturan Bisnis

Implementasi formula di [`src/utils/calculations.ts`](./src/utils/calculations.ts).

| Metrik | Formula | Status |
| --- | --- | --- |
| Savings Rate | `((Income - Expense) / Income) * 100` | Good ≥20% · Warning 10—19% · Critical <10% |
| Emergency Fund Runway | `Liquid Balance / Avg Monthly Expense` | Good ≥6 bln · Warning 3—5 bln · Critical <3 bln |
| Debt Service Ratio | `(Monthly Debt Pay / Income) * 100` | Good ≤30% · Warning 31—40% · Critical >40% |
| Overall Health | gabungan 3 metrik | critical jika debt >40% atau runway <1 bln; healthy ≥2 'good'; warning ≥2 'warning' |

- **Budget Calculator:** aturan **50/30/20** (Needs/Wants/Savings) + alokasi kustom. Fungsi `calculateBudgetAllocation`.
- **Transfer Saldo:** Type `transfer` **tidak masuk** kalkulasi income/expense. Balance update otomatis untuk kedua akun.

---

## [BASE] UI/UX Rules

- **Safe-area handling:** `SafeAreaView` edges=['top'] di semua screens; modal punya dynamic `paddingBottom` untuk keyboard + notch.
- **Keyboard handling:** Input field auto-adjust saat keyboard muncul (iOS/Android).
- **List** pakai `FlatList` dengan padding untuk clearance FAB; chart width responsif via `useWindowDimensions`.
- **Dark mode** otomatis.
- **Empty states**: ikon + teks bantu saat data kosong.

---

## [BASE] Fitur Utama
| Fitur | Deskripsi |
| --- | --- |
| **Multi-Account** | Cash, Bank, E-Wallet, Investment · balance tracking · transfer antar akun |
| **Transactions** | Income, expense, transfer, adjustment · kategori · filter · badge (Tagihan/Utang/Transfer) |
| **Financial Health** | Savings rate, emergency fund runway, debt service ratio · 3-level status |
| **Bills Tracker** | Tagihan rutin (monthly/yearly) · auto-reset · payment integration |
| **Debts/Receivables** | Utang & piutang · angsuran bertahap · payment history · undo per transaksi |
| **Budget Calculator** | Aturan 50/30/20 · alokasi kustom · export hasil |
| **Savings Targets** | Emergency fund, purchase, investment · progress tracking |
| **Export & Backup** | CSV (transactions), JSON (full backup), PDF (report) |
| **Transfer Saldo** | 1 transaksi, tidak masuk income/expense, badge oranye, display "From → To" |
| **OTA Updates** | Splash screen dengan auto check/download/apply update · progress bar · error handling |

Detail lengkap tiap fitur: [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md).

---

## [DINAMIS] Routes / Screens

- **6 tabs:** Dashboard, Transactions, Accounts, Bills, Debts, Tools (`app/(tabs)/`)
- **Modals:** `app/accounts/`, `app/bills/`, `app/debts/`, `app/targets/` (create/edit)
- **Screens:** `app/calculator.tsx` (budget), `app/export.tsx` (CSV/JSON/PDF), `app/targets.tsx`
- **Splash:** `components/splash/` (OTA update splash wrapper)

---

## [DINAMIS] Development Setup

```bash
npm install
npx expo start          # start Metro bundler
npx tsc --noEmit        # type check
npm run lint            # lint (expo lint)
```

---

## [DINAMIS] Build & Deploy

```bash
# Preview APK (arm64-v8a, internal)
eas build --profile preview --platform android
# Production AAB (Play Store)
eas build --profile production --platform android
# OTA updates (expo-updates dengan splash screen)
eas update --branch preview --message "Pesan"
```

`eas.json` memakai profile `preview` (APK arm64-v8a) dan `production` (AAB).

**OTA Update Flow:**
1. User launch app → Splash screen muncul
2. Check for updates (0-20%)
3. Download update (20-90%) dengan progress bar
4. Apply update (90-100%) → auto reload
5. App ready dengan update terbaru

Detail: [docs/OTA_UPDATE.md](./docs/OTA_UPDATE.md)

---

## [DINAMIS] Known Limitations

1. Transfer transaksi: Field `toAccountId` hanya untuk transfer; transaksi income/expense tetap single account.
2. Gambar struk: UI ada, integrasi `expo-image-picker` belum jalan.
3. Notifikasi tagihan belum diimplementasikan (`expo-notifications` belum terpasang).
4. JSON backup ada, fungsi **restore** belum dibangun.
5. Emergency Fund Runway memakai pengeluaran bulan berjalan (bukan rata-rata 3 bulan).
6. Debt Service Ratio mengasumsikan 10% cicilan/bulan (bukan data aktual).
7. OTA update progress bar: Simulasi (expo-updates tidak provide real download progress).

---

## [DINAMIS] Roadmap

Review: audit UI & fix bug APK → implementasi restore JSON → notifikasi tagihan → foto transaksi → produksi AAB.

Detail: [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md).

---

## Changelog

### v1.3.0 — 2026-08-15
- **OTA Update Splash Screen**
  - Splash screen dengan logo + tagline "Track Your Money, Build Your Future"
  - Auto check/download/apply update saat app launch
  - Progress bar dengan 3 stages: Checking (0-20%), Downloading (20-90%), Applying (90-100%)
  - Error handling: download failed dialog, slow connection dialog (>15s), error screen
  - Force update: semua update wajib di-download & apply
  - Development mode: auto-skip update check
  - Timeout: Check 10s, Download 30s
  - Components: `UpdateSplash`, `useOTAUpdate`, `UpdateDialogs`, `UpdateSplashWrapper`
  - Integrated di `app/_layout.tsx` sebagai root wrapper
  - Dark mode support untuk semua UI elements
  - Dokumentasi lengkap: `docs/OTA_UPDATE.md`

### v1.2.0 — 2026-08-14
- **Transfer Saldo Antar Akun**
  - Single transaction dengan field `toAccountId` (tidak lagi dual transaction)
  - Database migration v2 → v3: tambah kolom `toAccountId` di tabel `transactions`
  - Transfer tidak masuk kalkulasi income/expense (type `transfer` auto-excluded dari `getTotalByType`)
  - Badge "Transfer" dengan warna **oranye** (bukan ungu)
  - Display: Category "Transfer", subtitle "From Account → To Account" (tidak ada truncation)
  - Balance otomatis update kedua akun: sumber berkurang, tujuan bertambah
  - Delete transfer: reverse balance kedua akun otomatis
  - Entry point: tombol "Transfer" di tab Accounts (disabled jika akun < 2)
  - Validasi: block transfer jika saldo sumber tidak cukup

### v1.1.1 — 2026-08-09
- **UI/UX Bug Fixes**
  - Dark mode: chart components (DonutChart, BarChart) sekarang mengikuti tema sistem; inner circle donut & grid bar chart tidak lagi terang di dark mode
  - Dark mode: teks "Status Keuangan" di Dashboard & label Income/Expense di chart tetap kontras di dark mode
  - Dark mode: amount transaction (income hijau, expense merah) sekarang menggunakan shade terang (400) untuk kontras lebih baik
  - Dark mode: ThemedText component diperbaiki agar tidak menimpa warna eksplisit (text-white, text-green-600, dll)
  - Keyboard handling: kolom input tidak lagi tertutup keyboard di semua create/edit screens (Account, Bill, Debt, Target, Budget Calculator)
  - Safe area Android: bottom sheet payment modal (Pay Bill, Pay Debt) sekarang memiliki padding bottom untuk navigation bar Android
  - Border & text: semua elemen border dan text abu-abu sekarang memiliki varian dark mode yang konsisten

### v1.1.0 — 2026-08-09
- **Integrasi Bills & Debts dengan Accounts + Transactions**
  - Pembayaran tagihan/utang otomatis membuat transaksi expense/income
  - Saldo akun otomatis ter-update saat bayar/terima piutang
  - Modal konfirmasi pembayaran: pilih akun, tanggal, kategori editable, warning saldo kurang
  - Angsuran bertahap untuk utang/piutang (bayar sebagian, progress bar, auto-settled saat lunas)
  - Riwayat pembayaran per debt dengan undo per transaksi
  - Auto-reset tagihan bulanan/tahunan ke periode berikutnya
  - Badge transaksi: `Tagihan` (biru), `Utang` (merah), `Piutang` (hijau)
  - Undo payment: uncheck bill/debt → batalkan transaksi → saldo pulih otomatis
  - Debt lunas tetap tampil di list dengan badge `Lunas` dan opsi uncheck untuk reset semua pembayaran
- **Database Migration System**
  - Versioned migration via `PRAGMA user_version` (v1 → v2)
  - Schema changes: `transactions.billId`, `transactions.debtId`, `bills.lastPaidDate`, `debts.paidAmount`
  - Data lama aman saat upgrade
- **Bug Fixes**
  - Fix UI filter transaksi: hapus baris chip horizontal yang melebar, kembalikan segmented control bawaan
  - Fix debt lunas hilang dari list: semua tab sekarang menampilkan debt lunas dengan visual muted

### v1.0.0 — 2026-08-08
- Versi README pertama yang menggantikan template Expo starter.
- Blok [BASE] stabil pertama kali ditetapkan.
- Konten inti diambil dari `PROJECT_SUMMARY.md`.