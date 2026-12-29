# DESIGN.md — Pakem Desain Money Tracker

Dokumen ini adalah acuan visual dan interaksi untuk seluruh UI Money Tracker.
Sumber kebenaran token ada di kode: `src/ui/tokens.ts` dan `tailwind.config.js`.
Jika dokumen dan kode berbeda, kode menang dan dokumen harus diperbarui.

Arah visual: **Minimalist Glass · Cobalt** — kanvas porselen dingin, kartu
bersih ber-hairline tipis, aksen utama kobalt, dan glass halus hanya pada
permukaan mengambang (hero, tab bar, action bar). Fitur ERP tetap lengkap:
Beranda, Ledger, Planning, Laporan, Anggaran, Jadwal rutin, Utang, Target.

---

## 1. Prinsip

1. **Mobile-first, satu kolom.** Dirancang untuk lebar ponsel portrait 360–430dp.
2. **Angka adalah bintang.** Nominal utama duduk di `HeroCard` gradien kobalt
   dengan tipografi besar; sisanya tenang dan padat.
3. **Satu aksen utama: kobalt.** Emerald/amber/rose hanya untuk makna status
   (pemasukan/sehat, waspada, defisit/over-budget).
4. **Glass secukupnya.** Blur hanya di hero, tab bar, action bar, dan sheet
   header. Daftar dan form tetap solid agar terbaca dan ringan.
5. **Grup, bukan tumpukan kartu.** Baris sejenis digabung dalam `ListGroup`.
6. **Angka selalu tabular.** Semua nominal memakai `AppText money`
   (`fontVariant: ['tabular-nums']`).
7. **Konsisten native & web.** `inlineRem: 16` di Metro, semua warna lewat
   `useThemeColors()` / kelas `-light dark:-dark`, tanpa `className` pada
   komponen yang tidak di-map NativeWind (Modal, BlurView, LinearGradient, Svg, chart).
8. **Bahasa Indonesia, ringkas.** Tanpa tanda seru, tanpa jargon.
9. **Aksesibel.** Tap target >= 44px, kontras >= AA, mode gelap setara.

---

## 2. Token Warna

Sinkron di `src/ui/tokens.ts` dan `tailwind.config.js`.

### Palet terang dan gelap

| Token | Light | Dark | Pakai untuk |
| --- | --- | --- | --- |
| `canvas` | `#F4F6FB` | `#080B12` | Latar layar |
| `surface` | `#FFFFFF` | `#10151F` | Kartu, list group, sheet, header |
| `surfaceAlt` | `#EEF2F8` | `#171E2B` | Input, track, badge netral |
| `ink` | `#0F172A` | `#F1F5F9` | Teks utama |
| `muted` | `#5B6472` | `#94A3B8` | Teks sekunder, hint |
| `hairline` | `#E2E8F0` | `#243044` | Border 1px, pemisah |
| `accent` | `#1D4ED8` | `#60A5FA` | Kobalt: aksi utama, tab aktif, progres |
| `accentSoft` | `#DBEAFE` | `#172554` | Latar pilihan lembut |
| `inverse` | `#FFFFFF` | `#080B12` | Teks di atas bidang solid |
| `success` | `#036A4F` | `#34D399` | Pemasukan, sehat, lunas |
| `successSoft` | `#DDF3E9` | `#0C2B21` | Badge sukses |
| `danger` | `#BE123C` | `#FB7185` | Defisit, over-budget, hapus |
| `dangerSoft` | `#FCE8ED` | `#3A1420` | Badge bahaya |
| `warning` | `#9A4A06` | `#FBBF24` | Waspada, keinginan, non-halal |
| `warningSoft` | `#FDF1D8` | `#3A2A0B` | Badge peringatan |
| `glass` | `rgba(255,255,255,0.72)` | `rgba(15,23,42,0.66)` | Permukaan kaca |
| `glassBorder` | `rgba(255,255,255,0.65)` | `rgba(148,163,184,0.22)` | Hairline kaca |

### Hero (gradien kobalt)

| Token | Light | Dark |
| --- | --- | --- |
| `heroStart` | `#1E3A8A` | `#1E3A8A` |
| `heroEnd` | `#1D4ED8` | `#2563EB` |
| `heroInk` | `#FFFFFF` | `#FFFFFF` |
| `heroMuted` | `#D7E2FF` | `#D7E2FF` |
| `heroAccent` | `#BFDBFE` | `#BFDBFE` |
| `heroSuccess` | `#A7F3D0` | `#A7F3D0` |
| `heroDanger` | `#FECDD3` | `#FECDD3` |
| `heroLine` | `rgba(255,255,255,0.22)` | `rgba(255,255,255,0.22)` |

### Kontras terukur (WCAG 2.1)

| Pasangan | Light | Dark | Status |
| --- | --- | --- | --- |
| `ink` di `canvas` | 16.51 | 17.97 | AAA |
| `ink` di `surface` | 17.85 | 16.68 | AAA |
| `muted` di `surface` | 5.98 | 7.13 | AA |
| `muted` di `canvas` | 5.53 | 7.68 | AA |
| `muted` di `surfaceAlt` | 5.32 | 6.52 | AA |
| `accent` di `surface` | 6.70 | 7.19 | AA |
| `inverse` di `accent` | 6.70 | 7.74 | AA |
| `accent` di `accentSoft` | 5.49 | 5.78 | AA |
| `success` di `surface` | 6.61 | 9.51 | AA |
| `success` di `successSoft` | 5.69 | 7.90 | AA |
| `danger` di `surface` | 6.29 | 6.79 | AA |
| `danger` di `dangerSoft` | 5.36 | 6.00 | AA |
| `warning` di `surface` | 6.26 | 10.95 | AA |
| `warning` di `warningSoft` | 5.59 | 8.30 | AA |
| `heroInk` di `heroStart`/`heroEnd` | 10.36 / 6.70 | sama | AA–AAA |
| `heroMuted` di `heroEnd` | 5.17 | 5.17 | AA |
| `heroSuccess` di `heroEnd` | 5.23 | 5.23 | AA |
| `heroDanger` di `heroEnd` | 4.75 | 4.75 | AA |

---

## 3. Tipografi

Font sistem. Semua teks lewat `AppText`.

| Variant | Kelas | Ukuran | Berat | Pakai untuk |
| --- | --- | --- | --- | --- |
| `display` | `text-[34px] leading-[40px] font-extrabold` | 34 | 800 | Nominal utama di `HeroCard` |
| `title` | `text-2xl leading-8 font-bold` | 24 | 700 | Judul layar, judul sheet |
| `subtitle` | `text-[17px] leading-6 font-semibold` | 17 | 600 | Nama entitas, angka ringkasan |
| `body` | `text-[15px] leading-[22px]` | 15 | 400 | Isi baris, label tombol |
| `caption` | `text-[13px] leading-[18px]` | 13 | 400 | Label, hint, tanggal |
| `label` | `text-xs leading-4 font-semibold` | 12 | 600 | Badge, overline |

- `money` wajib untuk semua nominal uang dan persentase.
- Hindari uppercase/letter-spacing di luar `SectionHeader`/overline minimal.
- Tone: `default`, `muted`, `accent`, `success`, `danger`, `warning`,
  `inverse`, `hero*`.

---

## 4. Spacing, Bentuk, Elevasi

- **Padding layar**: 20; layar tab dengan tab bar mengambang `paddingBottom: 112`;
  layar stack dengan FAB `paddingBottom: 104`.
- **Kartu**: `p-4`, radius `card` (20), border 1px `hairline`.
- **ListGroup**: surface + border hairline; baris `px-4 py-3`, min 58px.
- **Radius**: `card 20`, `control 12`, `chip 999`, `sheet 24`.
- **Elevasi**: kartu datar; shadow hanya tab bar mengambang, FAB, dan tombol Catat.
- **Glass**: `GlassSurface` = `BlurView` (native, intensity 24–28) + overlay
  `glass` + border `glassBorder`; di web fallback ke overlay translucent.

---

## 5. Komponen (`src/ui/`)

- **AppText** — variant/tone/money.
- **Button** — `primary` kobalt, `secondary` surface+hairline, `ghost`,
  `danger`; ukuran `sm`/`md`/`lg`; `loading`.
- **Input / AmountInput** — field `surfaceAlt` border 2px; `AmountInput`
  auto-format ribuan; varian `hero` untuk `/record`.
- **Card / HeroCard** — `Card` solid ber-hairline; `HeroCard` gradien kobalt
  + highlight glass, teks putih.
- **GlassSurface** — permukaan kaca untuk elemen mengambang.
- **Screen** — `SafeAreaView` + `KeyboardAvoidingView` (iOS `padding` + offset
  header, Android `height`; `automaticallyAdjustKeyboardInsets` di iOS).
- **Sheet** — modal bottom sheet dengan `KeyboardAvoidingView` dan ScrollView
  yang tetap bisa digulir saat keyboard terbuka.
- **PageHeader / SectionHeader / ListGroup / ListRow** — header & daftar.
- **SegmentedControl** — pill, thumb kobalt.
- **Badge** — micro-badge tint lembut.
- **ProgressBar** — 6px, tone accent/success/warning/danger.
- **StatTile** — kartu ringkasan kecil.
- **BudgetBar** — label + persen + badge status + progress tipis.
- **TrendChart** — BarChart gifted-charts, kobalt (masuk) vs rose (keluar),
  label bulan sejajar di bawah grup, `parentWidth` dari lebar layar.
- **AppTabBar** — floating glass pill 4 tab (Beranda, Ledger, Planning,
  Laporan) + tombol Catat kobalt di tengah; konten di atas blur agar tombol
  tidak terpotong.
- **Fab**, **AccountPicker**, **CategoryPicker**, **DataState**, **states**,
  **confirm**, **useThemeColors**, **tokens**.

---

## 6. Navigasi & Pola Layar

- **Tab** (`app/(tabs)`): Beranda (`/`), Ledger (`/transactions`), Planning
  (`/planning`), Laporan (`/reports`) + Catat (`/record`).
- **Stack**: `/accounts`, `/budgets`, `/recurring`, `/recurring/create`,
  `/debts`, `/debts/create`, `/targets`, `/targets/create`, `/categories`,
  `/export`, `/accounts/create`, `/accounts/edit`.

| Layar | Susunan |
| --- | --- |
| Beranda | `PageHeader` -> `HeroCard` kobalt (kekayaan bersih, status, likuid, proyeksi) -> 3 aksi cepat glass -> alert jatuh tempo 7 hari (Catat 1-tap) -> arus kas + proyeksi -> notice non-halal -> anggaran (maks 3) -> skor kesehatan + delta MoM -> donut pengeluaran |
| Ledger | `PageHeader` -> `MonthSwitcher` -> ringkasan masuk/keluar -> cari -> segmented + filter -> daftar per tanggal (`ListGroup`) -> detail sheet |
| Planning | `PageHeader` -> `StatTile` utang/piutang -> kartu pemakaian anggaran + top 3 `BudgetBar` -> ringkasan (jatuh tempo, jadwal aktif, progres target) -> menu: Anggaran, Jadwal rutin, Target, Utang & piutang, Akun, Kategori |
| Laporan | `PageHeader` -> `MonthSwitcher` -> `HeroCard` ekuitas -> neraca (Aset/Liabilitas/Ekuitas) -> rincian akun -> `TrendChart` 6 bulan -> kebutuhan vs keinginan -> Ekspor & backup |
| Anggaran | `MonthSwitcher` -> total pemakaian -> kartu `BudgetBar` (tekan = ubah) -> FAB -> sheet tambah/ubah |
| Jadwal rutin | kartu aturan + tombol "Catat sekarang" + ubah/hapus + Switch aktif -> FAB -> form modal |
| Record | top bar -> jenis -> `HeroCard` + `AmountInput hero` -> kelompok -> Switch non-halal -> kategori -> akun -> catatan -> footer sticky glass |
| Akun / Utang / Target / Kategori / Ekspor | pola standar: header, ringkasan, `ListGroup`, FAB/sheet, form modal |

---

## 7. State & Feedback

- Loading awal: `DataState`; reload fokus memakai data lama (tanpa spinner
  penuh) agar tidak berkedip.
- Kosong: `EmptyState` + aksi langkah berikutnya.
- Galat: `ErrorState` + "Coba lagi"; galat aksi lewat `notify`.
- Konfirmasi destruktif: `confirmAction` (`destructive: true`).
- Validasi: `isPositiveMoney`/`parseAmount`; `/record` memakai galat inline.
- Non-halal: Switch menampilkan kategori otomatis di kotak `warningSoft`.

---

## 8. Format & Bahasa

- Uang: `formatMoney` (IDR, tanpa desimal) -> `Rp 1.250.000`; prefix `+`/`-`
  manual dengan `Math.abs`.
- Input nominal: `AmountInput` ribuan otomatis (`10000` -> `10.000`).
- Tanggal: ISO untuk data; tampilan `formatDate`, `formatDayHeading`,
  `formatMonthYear`, `formatMonthName`.
- Istilah baku: akun, saldo, pemasukan, pengeluaran, transfer, utang, piutang,
  target tabungan, anggaran, jadwal rutin, neraca, ekuitas, kekayaan bersih,
  kebutuhan, keinginan, non-halal.

---

## 9. Aksesibilitas & Batasan Teknis

- Tap target >= 44px; baris yang dapat ditekan >= 56px dan `active:opacity`.
- `accessibilityRole`/`accessibilityState` wajib di komponen interaktif.
- Mode gelap otomatis; setiap warna punya pasangan `-light`/`-dark`.
- Token baru ditambahkan di `tokens.ts`, `tailwind.config.js`, dan dokumen ini.
- Logika murni di `src/lib/`; komponen bersama di `src/ui/`.
- `metro.config.js` memakai `inlineRem: 16` agar ukuran native = web.
