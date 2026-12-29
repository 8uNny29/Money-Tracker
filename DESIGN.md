# DESIGN.md — Pakem Desain Money Tracker

Dokumen ini adalah acuan visual dan interaksi untuk seluruh UI Money Tracker.
Sumber kebenaran token ada di kode: `src/ui/tokens.ts` dan `tailwind.config.js`.
Jika dokumen dan kode berbeda, kode menang dan dokumen harus diperbarui.

Arah visual: **Executive Minimalist** — kanvas netral hangat, tinta slate,
kartu bersih dengan hairline tipis, aksen emerald untuk arus masuk/sehat, amber
untuk waspada, rose untuk defisit/over-budget. Kartu "vault" gelap terbalik
tetap dipakai untuk angka utama (kekayaan bersih/ekuitas). UX-nya berpusat pada
aksi: bottom nav 4 tab dengan tombol **Catat** di tengah, layar catat transaksi
penuh dengan nominal auto-format, dan beranda ringkasan eksekutif.

---

## 1. Prinsip

1. **Mobile-first, satu kolom.** Semua layar dirancang untuk lebar ponsel
   portrait 360–430dp. Ringkasan boleh berdampingan dua kolom; isi utama selalu
   satu kolom.
2. **Angka adalah bintang.** Nominal utama duduk di `HeroCard` dengan tipografi
   besar; sisanya tenang dan padat.
3. **Warna semantik.** `accent` (slate) untuk aksi utama; `success` (emerald)
   untuk pemasukan/sehat/lunas; `warning` (amber) untuk waspada/keinginan;
   `danger` (rose) untuk pengeluaran/defisit/over-budget/destruktif; `muted`
   untuk netral/non-halal.
4. **Kontrol pill, kontainer bersudut lembut.** Tombol, chip, segmented
   control, badge berbentuk kapsul; kartu 18px; sheet 24px; input 12px.
5. **Grup, bukan tumpukan kartu.** Baris sejenis digabung dalam `ListGroup`
   dengan hairline internal.
6. **Angka selalu tabular.** Semua nominal memakai `AppText money`
   (`fontVariant: ['tabular-nums']`).
7. **Bahasa Indonesia, ringkas.** Label benda, tombol kata kerja, pesan galat
   menyebut sebab dan akibat. Tanpa tanda seru, tanpa jargon.
8. **Aksesibel secara default.** Tap target >= 44px, label terbaca screen
   reader, kontras teks >= AA, mode gelap setara mode terang.
9. **Catat dalam satu tarikan.** Tombol Catat selalu di tengah bottom nav;
   layar catat memuat nominal, kategori, dan akun dalam satu gulir.
10. **Ringkas sebelum detail.** Daftar menampilkan inti; detail dan aksi
    destruktif muncul saat baris diketuk.

---

## 2. Token Warna

Didefinisikan dua kali dan **wajib sinkron**: `palette`/`darkPalette` di
`src/ui/tokens.ts` dan `theme.extend.colors` di `tailwind.config.js`.

### Palet terang dan gelap

| Token | Light | Dark | Pakai untuk |
| --- | --- | --- | --- |
| `canvas` | `#F6F5F2` | `#0D0F12` | Latar layar (netral hangat/slate) |
| `surface` | `#FFFFFF` | `#15181D` | Kartu, list group, sheet, header, tab bar |
| `surfaceAlt` | `#F0EFEB` | `#1D2128` | Input, track segmented, badge netral |
| `ink` | `#171A1F` | `#F2F3F5` | Teks utama, judul |
| `muted` | `#5B6472` | `#9AA3AF` | Teks sekunder, hint, ikon non-aktif |
| `hairline` | `#E2E0DA` | `#2A2F37` | Border 1px kartu/kontrol, pemisah |
| `accent` | `#1F2937` | `#E5E7EB` | Aksi utama, pilihan aktif |
| `accentSoft` | `#E8EAED` | `#262B33` | Latar pilihan/ikon lembut |
| `inverse` | `#FFFFFF` | `#0D0F12` | Teks/ikon di atas bidang solid |
| `success` | `#036A4F` | `#34D399` | Pemasukan, sehat, lunas, piutang |
| `successSoft` | `#DDF3E9` | `#0C2B21` | Latar badge sukses |
| `danger` | `#BE123C` | `#FB7185` | Pengeluaran, defisit, over-budget |
| `dangerSoft` | `#FCE8ED` | `#3A1420` | Latar badge bahaya |
| `warning` | `#9A4A06` | `#FBBF24` | Waspada, keinginan, non-halal |
| `warningSoft` | `#FDF1D8` | `#3A2A0B` | Latar badge peringatan |

### Token kartu vault (hero)

Kartu angka utama memakai palet **terbalik** terhadap tema.

| Token | Light (kartu gelap) | Dark (kartu terang) | Pakai untuk |
| --- | --- | --- | --- |
| `hero` | `#11151B` | `#F3F4F6` | Latar kartu vault |
| `heroInk` | `#F5F6F7` | `#11151B` | Nominal utama |
| `heroMuted` | `#9AA3AF` | `#5B6472` | Label di vault |
| `heroAccent` | `#E5E7EB` | `#1F2937` | Status netral di vault |
| `heroSuccess` | `#34D399` | `#047857` | Status sehat/surplus |
| `heroDanger` | `#FB7185` | `#BE123C` | Status kritis/defisit |
| `heroLine` | `#2A2F37` | `#D9DBDF` | Hairline pemisah di vault |

### Kontras terukur (WCAG 2.1)

| Pasangan | Light | Dark | Status |
| --- | --- | --- | --- |
| `ink` di `canvas` | 16.00 | 17.29 | AAA |
| `muted` di `surface` | 5.98 | 6.97 | AA |
| `muted` di `surfaceAlt` | 5.20 | 6.33 | AA |
| `accent` di `surface` | 14.68 | 14.37 | AAA |
| `inverse` di `accent` | 14.68 | 15.50 | AAA |
| `success` di `surface` | 6.61 | 9.26 | AA |
| `success` di `successSoft` | 5.69 | 7.90 | AA |
| `danger` di `surface` | 6.29 | 6.61 | AA |
| `danger` di `dangerSoft` | 5.36 | 6.00 | AA |
| `warning` di `surface` | 6.26 | 10.66 | AA |
| `warning` di `warningSoft` | 5.59 | 8.30 | AA |
| `accent` di `accentSoft` | 12.18 | 11.49 | AAA |
| `heroInk` di `hero` | 16.92 | 16.64 | AAA |
| `heroMuted` di `hero` | 7.18 | 5.44 | AA |
| `heroSuccess` di `hero` | 9.52 | 4.98 | AA |
| `heroDanger` di `hero` | 6.80 | 5.71 | AA |

Aturan kontras:

- Placeholder input wajib memakai `muted` dari `useThemeColors()`, bukan hex tetap.
- Di atas latar lembut berwarna pakai tone warna yang sama.
- Jangan menambah warna baru tanpa mengukur kontras pasangan light dan dark.

### Warna semantik di layar

| Makna | Tone | Contoh |
| --- | --- | --- |
| Aksi utama, pilihan aktif, transfer | `accent` | tombol Simpan, tab aktif |
| Pemasukan, sehat, lunas, piutang | `success` | `+Rp 500.000`, badge "Aman", surplus |
| Pengeluaran, defisit, over-budget | `danger` | `-Rp 25.000`, badge "Over-budget" |
| Waspada, keinginan, non-halal | `warning` | badge "Waspada", "Jatuh Tempo" |
| Netral, non-halal, penyesuaian | `muted` | catatan, tanggal, badge netral |

---

## 3. Tipografi

Font sistem perangkat (tanpa font kustom). Semua teks lewat `AppText`.

| Variant | Kelas | Ukuran | Berat | Pakai untuk |
| --- | --- | --- | --- | --- |
| `display` | `text-4xl font-extrabold` | 36 | 800 | Nominal utama di `HeroCard` |
| `title` | `text-2xl font-bold` | 24 | 700 | Judul layar (`PageHeader`), judul sheet |
| `subtitle` | `text-lg font-semibold` | 18 | 600 | Nama entitas, angka ringkasan |
| `body` | `text-base` | 16 | 400 | Isi baris, label tombol |
| `caption` | `text-sm` | 14 | 400 | Label metrik, hint, tanggal |
| `label` | `text-xs font-semibold` | 12 | 600 | Badge, overline |

Aturan:

- `money` (`fontVariant: ['tabular-nums']`) **wajib** untuk semua nominal uang
  dan persentase.
- Overline di `PageHeader` boleh memakai `uppercase tracking-wide` dengan
  `label muted`; di luar itu hindari uppercase.
- Label section memakai `caption font-semibold`, diikuti hint `caption muted`.
- Tone: `default`, `muted`, `accent`, `success`, `danger`, `warning`,
  `inverse`, `hero`, `heroMuted`, `heroAccent`, `heroSuccess`, `heroDanger`.

---

## 4. Spacing dan Layout

Skala (`spacing` di `tokens.ts`): `xs 4`, `sm 8`, `md 16`, `lg 24`, `xl 32`.

- **Padding layar**: 20 di semua sisi. Layar dengan FAB menambah
  `paddingBottom: 104`; layar scroll tanpa FAB `paddingBottom: 32`.
- **Kartu**: padding 16 (`p-4`), radius `card` (18), border 1px `hairline`,
  jarak antar kartu `gap-3`.
- **ListGroup**: kontainer `surface` radius `card` dengan border 1px
  `hairline`; baris `px-4 py-3`, tinggi minimum 56, dipisah `border-t`.
- **Header layar tab**: `PageHeader` — overline opsional + `title`, margin
  bawah 16.
- **Header layar stack**: judul tampil di header native; body tidak mengulang
  judul. Layar stack memakai `edges={['bottom']}`.
- **Form**: field `mb-4`; label `caption font-medium mb-2`; kelompok memakai
  `SectionHeader`; tombol aksi akhir `mt-2`; Batal `ghost` `mt-3`.
- **Ringkasan dua kolom**: dua `flex-1` berdampingan `gap-2`/`gap-3` (maks. dua
  untuk kartu `StatTile`).
- **Tab bar kustom** (`src/ui/AppTabBar.tsx`): 4 tab (Beranda, Ledger,
  Planning, Laporan) + tombol **Catat** bulat 56px `accent` di tengah yang
  terangkat 18px menuju `/record`. Item aktif: ikon `accent` dalam pill
  `accentSoft` + label `accent font-semibold`; non-aktif `muted`. Tinggi bar
  56 + safe-area bawah, latar `surface`, border atas 1px `hairline`.
- **FAB**: 64x64, `absolute bottom-6 right-5`, latar `accent`, ikon Feather 26
  `inverse`. Dipakai di layar stack daftar (Anggaran, Jadwal rutin, Utang,
  Target, Kategori).
- **Sheet**: menempel bawah, `rounded-t-sheet` (24), `maxHeight: 90%`, padding
  horizontal 20, atas 12, bawah `max(safeArea.bottom, 24)`; handle pill 40x4,
  judul `title` kiri, tombol tutup 44x44 bulat `surfaceAlt` kanan.
- **Layar catat (`/record`)**: full-screen modal tanpa header native; top bar
  tutup + judul; `SegmentedControl` jenis; `HeroCard` + `AmountInput hero`;
  field sesuai jenis; footer sticky `Button size="lg"`.

---

## 5. Bentuk, Border, Elevasi

| Token | Nilai | Tailwind | Pakai untuk |
| --- | --- | --- | --- |
| `radius.sm` | 8 | `rounded-[8px]` | Ikon kecil |
| `radius.md` | 12 | `rounded-control` | Input, tombol ikon, tile ikon |
| `radius.lg` | 18 | `rounded-card` | Kartu, list group, ringkasan |
| `radius.full` | 999 | `rounded-chip` | Tombol, segmented, badge, chip |
| — | 24 | `rounded-sheet` | Sheet (hanya sudut atas) |

- **Border**: kartu dan list group memakai border 1px `hairline`. Kontrol
  memakai border 1px `hairline`; input border 2px (transparan saat diam,
  `accent` fokus, `danger` galat).
- **Elevasi**: kartu datar tanpa shadow; shadow hanya untuk tombol Catat
  (`elevation: 6`), FAB, dan backdrop sheet.
- **Pemisah**: hairline 1px di dalam `ListGroup`, di dalam `HeroCard`
  (`heroLine`), dan antar baris.

---

## 6. Komponen

Semua komponen bersama ada di `src/ui/` dan diekspor dari `src/ui/index.ts`.

- **AppText** — variant/tone/money.
- **Button** — `primary` (solid `accent`), `secondary` (surface + hairline),
  `ghost`, `danger`; ukuran `sm`/`md`/`lg`; `loading`.
- **Input / AmountInput** — field `surfaceAlt` border 2px; `AmountInput`
  auto-format ribuan, varian `hero` untuk `/record`.
- **Card / HeroCard** — `Card` surface + hairline; `HeroCard` palet terbalik.
- **PageHeader** — overline + title + aksi kanan opsional.
- **SectionHeader** — title + hint + aksi opsional.
- **ListGroup / ListRow** — baris bergrup dengan ikon kotak `accentSoft`,
  trailing opsional, `divider`.
- **StatTile** — kartu ringkasan kecil: label, nilai (`money`), delta/hint.
- **BudgetBar** — label + persen + micro-badge status (Aman/Waspada/
  Over-budget) + `ProgressBar` tipis + sisa/defisit.
- **TrendChart** — grafik batang berpasangan emerald (masuk) vs rose (keluar)
  memakai `react-native-gifted-charts`.
- **ProgressBar** — track 6px (`h-1.5`), varian tone `accent/success/warning/danger`.
- **Badge** — micro-badge `px-2 py-0.5`, teks 11px, tone
  `neutral/accent/success/danger/warning`.
- **SegmentedControl**, **Sheet**, **AccountPicker**, **CategoryPicker**,
  **Fab**, **AppTabBar**, **Screen**, **DataState**, **states.tsx**,
  **confirm.ts**, **useThemeColors**, **tokens**.
- **DonutChart** (`src/features/dashboard/DonutChart.tsx`) — donut pengeluaran.

---

## 7. Pola Layar

### Navigasi

- **Tab** (`app/(tabs)`): Beranda (`/`), Ledger (`/transactions`), Planning
  (`/planning`), Laporan (`/reports`) + tombol Catat (`/record`).
- **Stack** (header native): `/accounts`, `/budgets`, `/recurring`,
  `/debts`, `/targets`, `/categories`, `/export`, form create/edit terkait.
- **Layar penuh**: `/record` (menerima `?mode=expense|income|transfer` dan
  prefill `categoryId`, `accountId`, `amount`, `note`).

### Susunan tiap layar

| Layar | Susunan wajib (atas ke bawah) |
| --- | --- |
| Beranda | `PageHeader` (overline bulan + "Beranda") -> `HeroCard` kekayaan bersih + status kesehatan + aset likuid + proyeksi akhir bulan -> 3 tile aksi cepat (Pengeluaran, Pemasukan, Transfer) -> alert "Jatuh tempo" (<= 7 hari) dengan tombol Catat 1-tap -> `SectionHeader` "Arus kas" + 2 `StatTile` Masuk/Keluar + kartu proyeksi saldo likuid -> notice bunga belum dibersihkan (bila ada) -> "Anggaran bulan ini" (maks. 3 `BudgetBar`) -> "Skor kesehatan" (rasio tabungan + delta MoM, dana darurat, rasio cicilan) -> "Pengeluaran" donut + rincian Kebutuhan/Keinginan/Sisa |
| Ledger | `PageHeader` "Ledger" -> `MonthSwitcher` -> 2 kartu Masuk/Keluar -> Input cari -> SegmentedControl Semua/Masuk/Keluar + tombol filter -> daftar per tanggal: heading + `ListGroup` baris padat (batang warna, judul + micro-badge, akun · catatan, nominal rata kanan) -> `TransactionDetailSheet` |
| Planning | `PageHeader` "Planning" -> 2 `StatTile` Utang/Piutang -> kartu pemakaian anggaran bulan ini + top 3 `BudgetBar` -> `ListGroup` ringkasan (jatuh tempo, jadwal rutin aktif, progres target) -> `ListGroup` menu: Anggaran, Jadwal rutin, Target tabungan, Utang & piutang, Akun, Kategori |
| Laporan | `PageHeader` "Laporan" -> `MonthSwitcher` -> `HeroCard` ekuitas + total aset/liabilitas -> `SectionHeader` "Neraca": Aset (Likuid, Investasi, Piutang, Total) + Liabilitas + Ekuitas -> rincian akun -> `TrendChart` 6 bulan + arus kas bersih + delta MoM -> Kebutuhan vs keinginan (progress) -> menu Ekspor & backup |
| Anggaran (stack) | `MonthSwitcher` -> kartu total pemakaian -> daftar kartu `BudgetBar` (tekan = ubah) -> FAB; tambah/ubah lewat Sheet (Kelompok/Kategori + pagu) |
| Jadwal rutin (stack) | daftar kartu jadwal (nama, badge frekuensi, kategori · akun, jatuh tempo berikutnya, nominal, tombol "Catat sekarang", ubah, hapus, Switch aktif) -> FAB -> form modal `/recurring/create` |
| Catat transaksi | top bar (tutup + judul) -> SegmentedControl jenis -> `HeroCard` + `AmountInput hero` -> (pengeluaran) Kelompok -> Switch "Bunga / dana non-halal" -> `CategoryPicker` / kategori otomatis -> `AccountPicker chips` -> Catatan -> footer sticky `Button size="lg"` |
| Akun | `PageHeader` "Akun" -> `HeroCard` total saldo -> 2 tombol (Transfer, Tambah akun) -> `ListGroup` baris akun |
| Utang & Piutang | 2 kartu ringkasan -> filter -> kartu utang expandable -> FAB |
| Target tabungan | kartu target + progress -> FAB; tambah dana lewat Sheet |
| Kategori | SegmentedControl Kebutuhan/Keinginan -> `ListGroup` -> FAB |
| Ekspor & cadangan | `SectionHeader` Ekspor / Backup / Google Drive + `ListGroup` aksi -> `Card` border `danger` untuk Restore |

---

## 8. State dan Feedback

- Loading awal: `DataState`; aksi simpan/hapus/ekspor: tombol `loading`.
- Kosong: `EmptyState` dengan satu aksi langkah berikutnya.
- Galat: `ErrorState` + "Coba lagi"; galat aksi lewat `notify`.
- Setelah mutasi: `reload()` lalu tutup sheet; tanpa update optimistis.
- Konfirmasi destruktif: `confirmAction` dengan `destructive: true`.
- Validasi: `isPositiveMoney`/`parseAmount`; `/record` memakai galat inline.
- Non-halal: Switch "Bunga / dana non-halal" menampilkan kategori otomatis di
  kotak `warningSoft` dan menyembunyikan picker kategori.

---

## 9. Format Angka, Tanggal, dan Teks

- **Uang**: `formatMoney` (Intl `id-ID`, IDR, tanpa desimal) -> `Rp 1.250.000`.
- **Input nominal**: `AmountInput` menampilkan ribuan otomatis saat diketik.
- **Tanggal**: ISO `YYYY-MM-DD` untuk data; tampilan `formatDate`,
  `formatDayHeading`, `formatMonthYear`, `formatMonthName`.
- **Persentase**: satu desimal untuk metrik, bulat untuk progress anggaran/target.
- **Gaya kalimat**: judul layar kata benda; tombol kata kerja; tanpa emoji,
  tanpa tanda seru; sapaan "Anda" konsisten bila perlu.
- **Istilah baku**: akun, saldo, pemasukan, pengeluaran, transfer, utang,
  piutang, target tabungan, anggaran, jadwal rutin, neraca, ekuitas, kekayaan
  bersih, kebutuhan, keinginan, non-halal.

---

## 10. Aksesibilitas dan Interaksi

- Tap target minimal 44x44; baris yang dapat ditekan `min-h` >= 56 dan
  `active:opacity-70`.
- `accessibilityRole` dan `accessibilityState` wajib di komponen interaktif.
- Semua nominal memakai `money`; warna dinamis dari `useThemeColors()`.
- Mode gelap otomatis; setiap warna punya pasangan `-light` dan `-dark`.
- Keyboard: form memakai `keyboardAvoiding` dan
  `keyboardShouldPersistTaps="handled"`.

---

## 11. Batasan Teknis

- Styling NativeWind v4; kelas warna berpasangan light/dark.
- Tidak menambah font kustom, library ikon lain, atau gradient dekoratif.
- Token baru ditambahkan di `src/ui/tokens.ts`, `tailwind.config.js`, dan
  dokumen ini.
- Komponen bersama di `src/ui/`, komponen fitur di `src/features/<fitur>/`.
- Logika murni (anggaran, analitik, recurring, format) di `src/lib/`.
