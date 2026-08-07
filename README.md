# Money Tracker

Aplikasi **personal money tracker** berbasis mobile, **100% offline / local-first**: semua data disimpan di device lewat SQLite, tanpa backend eksternal. Berisi fitur pencatatan transaksi, health score keuangan, tagihan, utang-piutang, target tabungan, dan kalkulator budget.

Semua nilai moneter diformat dalam **Rupiah (IDR)**. Dikembangkan dengan Expo SDK 54.

> **Untuk pembaca:** README ini dirancang sebagai *context document* agar **AI coding agent & developer** cepat memahami proyek. **Bagian [BASE] bersifat stabil dan jangan diedit.** Saat proyek berubah, update **hanya** bagian [DINAMIS] dan tambahkan entri [Changelog] — blok inti tetap utuh.

---

## [BASE] Status Proyek

- **Version:** 1.0.0 — Phase 1–3 Selesai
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
| Lainnya | `expo-print` & `expo-sharing` (export), `expo-linear-gradient`, `expo-file-system`, `expo-updates` |

Referensi SDK: [Expo SDK v54 docs](https://docs.expo.dev/versions/v54.0.0/).

---

## [BASE] Arsitektur & Struktur Folder

Alur data: **SQLite → repository → feature screen**. Database diinisialisasi di `app/_layout.tsx` (`SQLiteProvider`); setiap feature pakai repository ber-API async.

```text
src/
├─ components/          # Reusable UI: Button, Input, Screen, ThemedText, charts/
├─ db/
│  ├─ schema.ts         # SQL table definitions + TypeScript types
│  ├─ client.ts         # Init SQLite (PRAGMA WAL, foreign keys)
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
└─ _layout.tsx          # SQLiteProvider + Stack navigation
```

---

## [BASE] Data Model (SQLite — 5 tabel)

Definisi lengkap + type di [`src/db/schema.ts`](./src/db/schema.ts).

| Tabel | Isi inti |
| --- | --- |
| `accounts` | Multi-rekening: `cash`, `bank`, `e-wallet`, `investment` · type, balance, color, flag net worth |
| `transactions` | Transaksi: `income`, `expense`, `transfer`, `adjustment` · amount, category, date, note, `accountId` FK |
| `bills` | Tagihan rutin: `dueDate` (1–31), `frequency` monthly/yearly, `isPaid` |
| `debts` | Utang/piutang: `type` (`debt`/`receivable`), amount, dueDate, `isSettled` |
| `savings_targets` | Target tabungan: `category` (`emergency_fund`/`purchase`/`investment`), progress |

Relasi utama: `transactions.accountId` → `accounts.id`. Berkat `ON DELETE CASCADE` + SQLite foreign keys aktif.

---

## [BASE] Aturan Bisnis

Implementasi formula di [`src/utils/calculations.ts`](./src/utils/calculations.ts).

| Metrik | Formula | Status |
| --- | --- | --- |
| Savings Rate | `((Income - Expense) / Income) * 100` | Good ≥20% · Warning 10–19% · Critical <10% |
| Emergency Fund Runway | `Liquid Balance / Avg Monthly Expense` | Good ≥6 bln · Warning 3–5 bln · Critical <3 bln |
| Debt Service Ratio | `(Monthly Debt Pay / Income) * 100` | Good ≤30% · Warning 31–40% · Critical >40% |
| Overall Health | gabungan 3 metrik | critical jika debt >40% atau runway <1 bln; healthy ≥2 'good'; warning ≥2 'warning' |

- **Budget Calculator:** aturan **50/30/20** (Needs/Wants/Savings) + alokasi kustom. Fungsi `calculateBudgetAllocation`.
- Catatan data: Emergency Runway memakai pengeluaran bulan berjalan (bukan rata-rata 3 bulan); Debt Service Ratio mengasumsikan 10% cicilan per bulan. Lihat [Known Limitations](#known-limitations).

---

## [BASE] Konvensi Kode

- **TypeScript strict**; semua query SQLite **async**.
- **Format nilai** via `src/utils/formatters.ts` → `formatCurrency` (IDR), `formatDate`.
- **Safe-area** (`SafeAreaView`) di semua screen; **keyboard avoidance** di modals (iOS/Android).
- **List** pakai `FlatList` dengan padding untuk clearance FAB; chart width responsif via `useWindowDimensions`.
- **Dark mode** otomatis.
- **Empty states**: ikon + teks bantu saat data kosong.

---

## [DINAMIS] Fitur per Phase

| Phase | Fitur |
| --- | --- |
| 1 · Core Foundation | SQLite + TypeScript strict, multi-account, Quick Add transaksi, riwayat transaksi, auto-balance |
| 2 · Kesehatan Keuangan | Health Score, metrik **Savings Rate**, **Emergency Fund Runway**, **Debt Service Ratio**, chart bar + donut, Net Worth, tagihan & utang/piutang |
| 3 · Advanced Tools | Kalkulator Budget 50/30/20, Savings Targets, Export CSV / JSON backup / PDF, tab Tools hub |

Detail lengkap tiap fitur: [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md).

---

## [DINAMIS] Routes / Screens

- **6 tabs:** Dashboard, Transactions, Accounts, Bills, Debts, Tools (`app/(tabs)/`)
- **Modals:** `app/accounts/`, `app/bills/`, `app/debts/`, `app/targets/` (create/edit)
- **Screens:** `app/calculator.tsx` (budget), `app/export.tsx` (CSV/JSON/PDF), `app/targets.tsx`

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
# OTA updates (expo-updates sudah terpasang)
eas update --branch preview --message "Pesan"
```

`eas.json` memakai profile `preview` (APK arm64-v8a) dan `production` (AAB).

---

## [DINAMIS] Known Limitations

1. Transfer transaksi belum sepenuhnya didukung (field akun tujuan belum aktif).
2. Gambar struk: UI ada, integrasi `expo-image-picker` belum jalan.
3. Notifikasi tagihan belum diimplementasikan (`expo-notifications` belum terpasang).
4. JSON backup ada, fungsi **restore** belum dibangun.
5. Emergency Fund Runway memakai pengeluaran bulan berjalan (bukan rata-rata 3 bulan).
6. Debt Service Ratio mengasumsikan 10% cicilan/bulan (bukan data aktual).

---

## [DINAMIS] Roadmap

Review: audit UI & fix bug APK → implementasi restore JSON → notifikasi tagihan → foto transaksi → transfer type → produksi AAB → alur `eas update`.

Detail: [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md).

---

## Changelog

### v1.0.0 — 2026-08-08
- Versi README pertama yang menggantikan template Expo starter.
- Blok [BASE] stabil pertama kali ditetapkan.
- Konten inti diambil dari `PROJECT_SUMMARY.md`.
