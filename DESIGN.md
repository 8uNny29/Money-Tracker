# DESIGN.md — Pakem Desain Money Tracker

Dokumen ini adalah acuan visual dan interaksi untuk seluruh UI Money Tracker.
Sumber kebenaran token ada di kode: `src/ui/tokens.ts` dan `tailwind.config.js`.
Jika dokumen dan kode berbeda, kode menang dan dokumen harus diperbarui.

Arah visual: **Calm Ledger** — kanvas hangat, tinta gelap, aksen emerald, kartu
datar bergaris tipis, angka tabular. Dials: **ENERGY 1 / RHYTHM 2 / MOTION 1**.
Tenang, padat data, tanpa dekorasi.

---

## 1. Prinsip

1. **Data dulu, chrome belakangan.** Setiap layar menjawab satu pertanyaan
   (berapa saldo, ke mana uang pergi, apa yang harus dibayar). Tidak ada hero,
   ilustrasi dekoratif, atau kartu yang tidak membawa angka.
2. **Datar dan bergaris.** Permukaan dibedakan lewat warna dan hairline 1px,
   bukan bayangan atau gradien.
3. **Satu aksen.** Emerald hanya untuk aksi utama, nilai positif, dan status
   aman. Merah hanya untuk bahaya/kerugian. Kuning hanya untuk perhatian.
4. **Angka selalu tabular.** Semua nominal uang memakai `AppText money` agar
   digit sejajar dan tidak "melompat" saat berubah.
5. **Bahasa Indonesia, ringkas.** Label benda, tombol kata kerja, pesan galat
   menyebut sebab dan akibat. Tanpa tanda seru, tanpa jargon.
6. **Aksesibel secara default.** Tap target >= 44px, label terbaca screen
   reader, kontras teks >= AA, mode gelap setara dengan mode terang.

---

## 2. Token Warna

Didefinisikan dua kali dan **wajib sinkron**: `palette`/`darkPalette` di
`src/ui/tokens.ts` dan `theme.extend.colors` di `tailwind.config.js`.
Di komponen, pakai kelas Tailwind berpasangan
`bg-surface-light dark:bg-surface-dark`, bukan hex langsung.

### Palet terang dan gelap

| Token | Light | Dark | Pakai untuk |
| --- | --- | --- | --- |
| `canvas` | `#F7F5F0` | `#121312` | Latar layar, latar progress track, latar badge netral |
| `surface` | `#FFFFFF` | `#1A1B1A` | Kartu, input, sheet, header, tab bar |
| `ink` | `#17181A` | `#F2F0EA` | Teks utama, judul, ikon netral |
| `muted` | `#6B6F76` | `#A2A6A0` | Teks sekunder, hint, tanggal, label metrik, ikon non-aktif |
| `hairline` | `#E3DFD6` | `#2C2E2C` | Border 1px kartu/input, garis pemisah, hairline section |
| `accent` | `#0F766E` | `#34A899` | Aksi utama, pemasukan, progres aman, ikon aktif |
| `accentSoft` | `#E4F1EE` | `#17302C` | Latar badge/status aman, latar pilihan aktif |
| `danger` | `#B42318` | `#F27A6E` | Pengeluaran, utang, aksi destruktif, galat |
| `dangerSoft` | `#FBEAE8` | `#351C19` | Latar badge bahaya/status kritis |
| `warning` | `#B54708` | `#E0A05A` | Perhatian, keinginan, status waspada, notice purifikasi |
| `warningSoft` | `#FCF0E3` | `#33241A` | Latar badge peringatan |
| `success` | `#0F766E` | `#34A899` | Alias `accent`; belum dipakai komponen mana pun |

### Kontras terukur (WCAG 2.1)

| Pasangan | Light | Dark | Status |
| --- | --- | --- | --- |
| `ink` di `canvas` | 16.31 | 16.34 | AAA |
| `ink` di `surface` | 17.77 | 15.16 | AAA |
| `muted` di `surface` | 5.05 | 6.99 | AA |
| `muted` di `canvas` | 4.63 | 7.54 | AA |
| `accent` di `surface` | 5.47 | 5.93 | AA |
| `accent` di `canvas` | 5.02 | 6.39 | AA |
| teks `inverse` di `accent` | 5.47 (putih) | 6.39 (canvas) | AA |
| teks `inverse` di `danger` | 6.57 (putih) | 6.90 (canvas) | AA |
| `accent` di `accentSoft` | 4.72 | 4.82 | AA |
| `danger` di `dangerSoft` | 5.65 | 5.85 | AA |
| `warning` di `warningSoft` | 4.84 | 6.64 | AA |

Aturan kontras:

- Jangan menaruh `muted` di atas `accentSoft` (4.35, gagal AA). Di atas latar
  berwarna lembut, pakai tone warna yang sama (`accent`/`danger`/`warning`).
- Placeholder input wajib memakai `muted` atau lebih gelap. Hex `#9CA3AF`
  (2.54 di `surface`) **tidak boleh** dipakai lagi.
- Jangan menambah warna baru tanpa mengukur kontras pasangan light dan dark.

### Warna semantik di layar

| Makna | Tone | Contoh |
| --- | --- | --- |
| Pemasukan, nilai positif, aksi utama | `accent` | `+Rp 1.000.000`, tombol Simpan, progress aman |
| Pengeluaran, utang, nilai negatif, destruktif | `danger` | `-Rp 45.000`, kartu Restore, tombol Hapus |
| Keinginan, perhatian, waspada | `warning` | slice Keinginan, notice bunga belum dibersihkan |
| Netral/sekunder | `muted` | label, tanggal, catatan, akun non-aktif |
| Non-halal / sistem | `muted` | nominal transaksi `bunga_bank`, badge "Non-halal" |
| Di luar net worth | `neutral` badge | badge "Di luar net worth" |

Warna slice donut pengeluaran:

- Kebutuhan -> `accent` (`#0F766E`)
- Keinginan -> `warning` (`#B54708`)
- Belum terkategori -> `muted` (`#6B6F76`)

### Palet warna akun

Pilihan warna akun (`ACCOUNT_COLORS` di
`src/features/accounts/constants.ts`) adalah satu-satunya daftar warna bebas
yang diizinkan, karena nilainya disimpan di database:

`#0F766E`, `#B54708`, `#1D4ED8`, `#7C3AED`, `#BE123C`, `#0E7490`, `#4D7C0F`, `#6B6F76`

Warna akun hanya dipakai sebagai bulatan penanda (10px di picker/daftar, 40px
di kartu akun, 32px di form), tidak pernah sebagai latar teks.

### Lapisan transparan

- Backdrop sheet: `black/40`. Backdrop dialog: `black/50`.
- Jangan memakai opacity pada teks untuk membuat warna baru; gunakan token.

---

## 3. Tipografi

Font sistem perangkat (tanpa font kustom, tanpa `expo-font`). Semua teks lewat
`AppText` (`src/ui/AppText.tsx`).

| Variant | Kelas | Ukuran | Berat | Pakai untuk |
| --- | --- | --- | --- | --- |
| `display` | `text-3xl font-bold` | 30 | 700 | Judul layar utama, angka total saldo |
| `title` | `text-2xl font-bold` | 24 | 700 | Judul layar modal/form, judul sheet, status kesehatan |
| `subtitle` | `text-lg font-semibold` | 18 | 600 | Nama akun/utang/target, judul bagian di kartu, angka ringkasan |
| `body` | `text-base` | 16 | 400 | Isi baris transaksi, teks kartu, label tombol |
| `caption` | `text-sm` | 14 | 400 | Label metrik, hint, tanggal, catatan, teks tombol kecil |
| `label` | `text-xs font-semibold` | 12 | 600 | Badge |

Aturan:

- Satu layar hanya punya satu `display` sebagai judul. Pengecualian: satu
  angka total utama boleh memakai `display` (contoh: total saldo di layar
  Akun). Judul modal memakai `title`.
- Bobot tambahan hanya `font-medium` (untuk nama transaksi, label field) dan
  `font-semibold` (angka penting/tombol). Jangan memakai `font-bold` di luar
  `display`/`title`.
- Nominal uang **wajib** `money` (`fontVariant: ['tabular-nums']`), termasuk
  nominal di dalam badge/ringkasan, persentase, dan progress.
- Dilarang: font monospace dekoratif, `uppercase`, `letterSpacing`, teks
  miring, dan ukuran di luar skala di atas.
- Angka di tengah donut memakai `body font-bold` + `money`; label tengah
  `caption muted`.
- Teks panjang dipotong dengan `numberOfLines={1}` hanya untuk nama di baris
  sempit; catatan transaksi boleh membungkus.

Tone `AppText`: `default` (`ink`), `muted`, `accent`, `danger`, `warning`,
`inverse` (putih di light, `canvas` di dark — untuk teks di atas bidang solid).

---

## 4. Spacing dan Layout

Skala (`spacing` di `tokens.ts`, kelipatan 4):

| Token | Nilai | Pakai untuk |
| --- | --- | --- |
| `xs` | 4 | Jarak ikon-teks rapat, `mt-1` |
| `sm` | 8 | `gap-2`, padding dalam kontrol kecil |
| `md` | 16 | Padding layar, padding kartu, gutter |
| `lg` | 24 | Jarak antar blok besar |
| `xl` | 32 | Padding bawah layar scroll |

Aturan layout:

- **Padding layar**: 16 di semua sisi (`contentContainerStyle` ScrollView /
  FlatList). Layar dengan FAB menambah `paddingBottom: 96`; layar scroll tanpa
  FAB `paddingBottom: 32`.
- **Gutter** horizontal = 16 (`spacing.gutter` di Tailwind).
- **Kartu**: padding 16 (`p-4`), jarak antar kartu `gap-3` (12).
- **Form**: setiap field `mb-4`; label field `caption font-medium mb-2`;
  tombol aksi terakhir diikuti `mt-2`/`mt-3`; tombol Batal `ghost` di bawah
  tombol utama.
- **Jarak vertikal antar blok**: 16 (`mb-4`), 12 untuk header bagian (`mb-3`).
- **Baris nominal**: angka rata kanan, label kiri; gunakan
  `flex-row justify-between items-baseline`.
- **Layar tab**: `headerShown: false`; judul layar dirender di dalam konten
  (`display`), dengan caption tanggal di atasnya bila relevan.
- **Layar modal stack** (`accounts/create`, `accounts/edit`, `debts/create`,
  `targets/create`): header native menampilkan judul; konten memakai
  `edges={['bottom']}` dan judul `title` di dalam body.
- **Tab bar**: tinggi 76, padding atas 8, bawah 14, border atas 1px `hairline`,
  latar `surface`, ikon Feather 22, label 11px semibold, aktif `accent`,
  non-aktif `muted`.
- **FAB**: 56x56, lingkaran penuh, `absolute bottom-6 right-6`, latar `accent`,
  ikon Feather 24 `inverse`. Satu FAB per layar.
- **Sheet**: menempel bawah, `rounded-t-sheet`, `maxHeight: 88%`, padding
  horizontal 20, atas 20, bawah `max(safeArea.bottom, 24)`. Header sheet:
  judul `title` kiri, tombol tutup 44x44 kanan (`×` muted). Isi sheet di dalam
  ScrollView.
- **Lebar konten**: mengikuti lebar perangkat (portrait); tidak ada max-width
  khusus. Tablet mengikuti aturan yang sama.

---

## 5. Bentuk, Border, Elevasi

| Token | Nilai | Tailwind | Pakai untuk |
| --- | --- | --- | --- |
| `radius.sm` | 8 | `rounded-control` | Tombol, input, segmented control, item picker, kotak warna/checkbox |
| `radius.md` | 12 | `rounded-card` | Kartu, dialog |
| `radius.lg` | 16 | `rounded-sheet` | Sheet (hanya sudut atas) |
| — | 6 | `rounded-[6px]` | Badge, thumb segmented control (turunan kecil dari `sm`) |
| — | penuh | `rounded-full` | FAB, bulatan akun, progress bar, dot |

- **Border**: selalu 1px `hairline` di kartu, input, tombol secondary,
  segmented control, item picker non-aktif. Item aktif: 1px `accent` + latar
  `accentSoft`. Input galat: 1px `danger`.
- **Elevasi**: kartu **tanpa shadow**. Satu-satunya bayangan adalah FAB
  (`elevation: 4` Android) dan sheet yang dimodelkan lewat backdrop gelap +
  `Modal` slide. Jangan menambah `shadow-*` pada kartu.
- **Gradien**: tidak dipakai di UI aplikasi (hanya latar splash native).
- **Pemisah**: hairline 1px `hairline`, dipakai di bawah `SectionHeader`,
  antar baris transaksi, dan di dalam kartu yang memisahkan ringkasan.

---

## 6. Komponen

Semua komponen bersama ada di `src/ui/` dan diekspor dari `src/ui/index.ts`.
Layar **tidak boleh** menyalin ulang gaya komponen ini dengan kelas Tailwind
mentah; ubah komponennya bila perlu varian baru.

### AppText
Variant dan tone di bagian Tipografi. `money` untuk semua angka uang.

### Button (`src/ui/Button.tsx`)
- Variant: `primary` (solid `accent`, teks `inverse`), `secondary` (latar
  `surface`, border `hairline`, teks `ink`), `ghost` (transparan, teks `ink`),
  `danger` (solid `danger`, teks `inverse`).
- Tinggi minimum 44 (`min-h-[44px]`), padding horizontal 20, radius `control`,
  teks `body font-semibold`, satu baris (`numberOfLines={1}`).
- State: normal, ditekan (`active:opacity-80`, ghost `active:opacity-60`),
  nonaktif (`opacity-50`), loading (spinner + teks, tombol nonaktif).
- `accessibilityRole="button"`, `accessibilityLabel` = judul,
  `accessibilityState={{ disabled, busy }}`.
- Tombol destruktif memakai `danger`; konfirmasi tetap lewat `confirmAction`.
- Tombol aksi di kartu berdampingan dengan `flex-1` dan `gap-2`.

### Input (`src/ui/Input.tsx`)
- Label di atas (`caption font-medium`), field `min-h-[44px]`, border 1px,
  radius `control`, padding 16/12, latar `surface`, teks `ink`.
- Hint di bawah (`caption muted`), galat di bawah (`caption danger`, border
  `danger`). Galat menggantikan hint.
- `accessibilityLabel` diambil dari label; placeholder contoh singkat
  ("Contoh: Dompet", "0", "YYYY-MM-DD (opsional)").
- Input nominal: `keyboardType="numeric"`, `placeholder="0"`; input tanggal
  berupa teks ISO `YYYY-MM-DD` (belum ada date picker native).
- Fokus terlihat wajib ada untuk input baru (lihat bagian 10).

### Card (`src/ui/Card.tsx`)
Latar `surface`, border 1px `hairline`, radius `card`, padding 16. Tanpa
shadow. Kartu boleh menerima border warna (`border-warning-*` untuk notice,
`border-danger-*` untuk zona destruktif).

### Screen (`src/ui/Screen.tsx`)
Pembungkus semua layar: latar `canvas`, SafeAreaView (`edges` default
`['top']`), opsi `scroll`, `keyboardAvoiding`, dan slot `fab`. Konten scroll
selalu padding 16. Layar modal stack memakai `edges={['bottom']}`.

### SectionHeader (`src/ui/SectionHeader.tsx`)
Judul `subtitle` + hairline 1px di bawahnya + hint `caption muted` opsional.
Ini motif identitas Calm Ledger: setiap kelompok data utama dipisah
`SectionHeader`.

### SegmentedControl (`src/ui/SegmentedControl.tsx`)
Pilihan tunggal horizontal (`accessibilityRole="tab"`,
`accessibilityState.selected`). Wadah `canvas` + border `hairline` + radius
`control` + padding 4. Item aktif `surface` + border `hairline` + teks
`ink font-semibold`; non-aktif teks `muted`. Tinggi item minimum 44. Maksimal
4 opsi dalam satu baris; lebih dari itu pakai sheet filter atau picker.

### Sheet (`src/ui/Sheet.tsx`)
Modal bottom sheet untuk form tambah cepat, transfer, bayar utang, filter.
Selalu punya judul, tombol tutup, dan tombol aksi utama di akhir isi. Menutup
lewat backdrop atau tombol tutup. Backdrop `black/40`, panel `surface`,
`rounded-t-sheet`, `animationType="slide"`. Sheet bukan halaman; operasi
panjang atau form multi-langkah memakai layar modal stack.

### Badge (`src/ui/Badge.tsx`)
Label kecil `label` (12px semibold), radius 6, padding 8/4. Tone: `neutral`
(`canvas` + teks `muted`), `accent` (`accentSoft` + `accent`), `danger`,
`warning`. Badge hanya untuk informasi yang tidak sudah tertulis di judul —
jangan mengulang teks judul.

### ProgressBar (`src/ui/ProgressBar.tsx`)
Track `canvas` tinggi 8, radius penuh, isi `accent`/`warning`/`danger`,
`accessibilityRole="progressbar"` dengan nilai 0–100. Nilai di-clamp 0–100.
Selalu sertakan angka persentase/nominal di dekatnya; progress bar bukan
satu-satunya penyampai nilai.

### Fab (`src/ui/Fab.tsx`)
Tombol bulat 56px di kanan bawah untuk aksi tambah utama layar daftar. Ikon
Feather default `plus`, label aksesibel wajib. Tidak dipakai di layar form.

### AccountPicker (`src/ui/AccountPicker.tsx`)
Daftar radio vertikal: bulatan warna akun, nama, saldo `money` muted.
Item aktif `accentSoft` + border `accent`. Tinggi item minimum 44. Bila
kosong, tampilkan caption "Belum ada akun yang bisa dipilih.".

### CategoryPicker (`src/ui/CategoryPicker.tsx`)
Chip radio yang membungkus (`flex-row flex-wrap gap-2`). Tinggi minimum 44,
padding 12/8, border `hairline`; aktif `accentSoft` + border `accent` + teks
`accent`. Mendukung `label` dan `emptyLabel`.

### State: DataState, LoadingState, EmptyState, ErrorState (`src/ui/states.tsx`, `DataState.tsx`)
Semua layar berdata wajib memakai `DataState`:
- `loading`: spinner + "Memuat data..." (`LoadingState`).
- `error`: judul "Terjadi kesalahan", pesan, tombol "Coba lagi" secondary
  (`ErrorState`).
- `empty`: judul `subtitle`, hint `caption muted`, satu tombol aksi utama
  (`EmptyState`).
- `emptyTitle` selalu diisi; hint menjelaskan langkah berikutnya, bukan
  sekadar "tidak ada data".

### Konfirmasi dan notifikasi (`src/ui/confirm.ts`)
- `confirmAction`: Alert native. Judul kata benda/aksi singkat, pesan
  menyebut akibat (mis. "Saldo akun akan menyesuaikan otomatis."), label
  konfirmasi kata kerja ("Hapus", "Restore", "Batalkan"), `destructive: true`
  untuk hapus/restore/undo. Label batal default "Batal".
- `notify`: Alert informasi untuk hasil sukses/gagal dan validasi. Judul
  singkat, pesan sebab + akibat. Tidak ada toast/snackbar kustom.

### DonutChart (`src/features/dashboard/DonutChart.tsx`)
Donut pengeluaran: radius 88, inner 58, warna inner mengikuti `surface`
(`#FFFFFF` / `#1A1B1A`). Tengah: label `caption muted` + nilai `body bold
money`. Legenda di bawah: kotak warna 12px radius `sm`, label `caption`,
persentase `caption muted money`. Kosong: caption "Belum ada pengeluaran
bulan ini.".

### Ikon
Hanya `Feather` dari `@expo/vector-icons`. Ukuran 20 (daftar/alat), 22 (tab),
24 (FAB). Warna ikon mengikuti konteks: `accent` untuk aksi/penanda, `muted`
untuk non-aktif/dekoratif, `ink` untuk netral. Ikon dekoratif tidak perlu
label; tombol berikon wajib punya `accessibilityLabel`.

---

## 7. Pola Layar

| Layar | Susunan wajib |
| --- | --- |
| Ringkasan (Dashboard) | Caption bulan + `display` "Ringkasan" -> kartu status keuangan (status + net worth + aset likuid) -> notice purifikasi (bila ada) -> `SectionHeader` "Metrik kunci" + kartu 3 progress -> `SectionHeader` "Pengeluaran" + kartu donut & rincian bucket/sisa |
| Transaksi | `display` "Transaksi" -> MonthSwitcher -> ringkasan Masuk/Keluar/Selisih (3 kolom) -> Input cari -> SegmentedControl jenis + tombol Filter -> daftar per tanggal (heading `caption muted`) -> FAB |
| Akun | `display` "Akun" -> kartu total saldo + jumlah akun -> `SectionHeader` "Daftar akun" -> kartu akun (bulatan, nama, badge, jenis, saldo, Ubah/Hapus) -> tombol Transfer + Tambah akun |
| Utang & Piutang | `display` "Utang & Piutang" -> dua kartu ringkasan (Saya berutang danger / Piutang saya accent) -> SegmentedControl filter -> kartu utang (badge arah, jatuh tempo, sisa/dari, progress, riwayat saat diperluas, Bayar/Terima + Hapus) -> FAB |
| Target tabungan | `display` "Target tabungan" -> kartu target (nama, badge jenis/tercapai, persen, progress, terkumpul/target, Tambah dana + Hapus) -> FAB |
| Kategori | `display` "Kategori" -> SegmentedControl Kebutuhan/Keinginan -> daftar kartu ringkas (nama + Ubah/Hapus) -> FAB; tambah/ubah lewat Sheet |
| Alat | `display` "Alat" -> daftar kartu tautan (ikon dalam bulatan `canvas`, judul, hint, chevron) |
| Ekspor & cadangan | `title` + caption penjelasan -> `SectionHeader` "Ekspor" (CSV, PDF) -> `SectionHeader` "Backup" (JSON, Restore dengan border danger) |

Form modal (`Tambah/Ubah akun`, `Catatan utang`, `Target baru`):
judul `title` -> field berurutan -> tombol Simpan (`loading` saat proses) ->
tombol Batal `ghost`. Validasi gagal memakai `notify`, bukan teks galat inline
(kecuali `Input error` untuk validasi per-field di masa depan).

---

## 8. State dan Feedback

- **Loading awal**: `DataState` loading. Untuk aksi simpan/hapus/ekspor:
  tombol `loading` (spinner + label progress, mis. "Menyiapkan...",
  "Memulihkan...").
- **Kosong**: `EmptyState` dengan satu aksi yang membawa pengguna ke langkah
  berikutnya (mis. "Tambah akun").
- **Galat**: `ErrorState` dengan tombol "Coba lagi"; galat aksi memakai
  `notify` dengan judul "Gagal ..." dan pesan dari `errorMessage`.
- **Setelah mutasi**: panggil `reload()` (atau `onSaved`) dan tutup sheet;
  tidak ada update optimistis.
- **Konfirmasi destruktif**: selalu `confirmAction` dengan `destructive: true`
  sebelum hapus akun/transaksi/utang/kategori/target, undo pembayaran, dan
  restore backup.
- **Validasi**: sebelum menulis, cek field wajib dan nominal positif dengan
  `isPositiveMoney`/`parseAmount`; pesan validasi lewat `notify` menyebut apa
  yang harus diisi.
- **Kejadian domain non-halal**: checkbox "Bunga / dana non-halal" di QuickAdd
  memakai kotak centang 24px, aktif `accent` dengan tanda `✓` `inverse`.

---

## 9. Format Angka, Tanggal, dan Teks

- **Uang**: `formatMoney` (Intl `id-ID`, IDR, tanpa desimal) -> `Rp 1.250.000`.
  Nilai negatif di tampilan transaksi ditulis manual dengan prefix `-` dan
  `Math.abs`; pemasukan memakai `+`. Warna mengikuti tone, bukan tanda saja.
- **Input nominal**: `parseAmount` menerima format Indonesia; placeholder `0`.
- **Tanggal**: ISO `YYYY-MM-DD` untuk data dan input. Tampilan memakai
  `formatDate` ("23 Des 2026"), `formatDayHeading` ("Selasa, 23 Desember"),
  `formatMonthYear` ("Desember 2026"), `formatMonthName` ("Des").
- **Persentase**: satu desimal untuk metrik (`20.0%`), bulat untuk progress
  target/utang (`Math.round`).
- **Gaya kalimat**:
  - Judul layar: kata benda, Title Case hanya pada nama fitur yang sudah baku
    ("Utang & Piutang", "Target tabungan", "Ekspor & cadangan").
  - Label tombol: kata kerja atau kata benda aksi singkat ("Simpan", "Tambah
    dana", "Catat transaksi", "Pilih file backup").
  - Label field: kata benda ("Nama akun", "Nominal", "Jatuh tempo").
  - Hint/empty state: kalimat lengkap dengan titik, menjelaskan kegunaan atau
    langkah berikutnya.
  - Sapaan: hindari pronomina bila bisa; bila perlu, pakai "Anda" konsisten.
    Jangan mencampur "kamu"/"Anda" dalam satu layar.
  - Tanpa emoji, tanpa tanda seru, tanpa singkatan tidak baku.
- **Istilah baku**: akun, saldo, pemasukan, pengeluaran, transfer, utang,
  piutang, target tabungan, sub-kategori, kebutuhan, keinginan, net worth.

---

## 10. Aksesibilitas dan Interaksi

- **Tap target** minimal 44x44 (`min-h-[44px]`; tombol ikon `min-w-[44px]`).
  Link teks di dalam baris (mis. "Hapus") tetap dibungkus Pressable 44px.
- **Peran dan state**: `accessibilityRole` (`button`, `radio`, `tab`,
  `checkbox`, `progressbar`) dan `accessibilityState` (`selected`, `checked`,
  `disabled`, `busy`) wajib di komponen interaktif.
- **Label**: tombol ikon/FAB punya `accessibilityLabel`; `TextInput` mewarisi
  `accessibilityLabel` dari `label`; picker menyebut nama + saldo.
- **Fokus**: elemen interaktif harus menampilkan fokus yang terlihat (outline
  atau border `accent`) saat dinavigasi keyboard/web. Input memakai border
  `accent` saat fokus.
- **Mode gelap**: otomatis lewat `useColorScheme()`; setiap warna baru wajib
  punya pasangan `-light` dan `-dark`. Navigasi, tab bar, header, status bar,
  dan latar PDF mengikuti palet.
- **Motion**: hanya transisi sheet (`slide`) dan umpan balik tekan
  (`active:opacity`). Tidak ada animasi dekoratif, parallax, atau auto-carousel.
  Jika menambah animasi, gunakan `react-native-reanimated` dan hormati
  pengaturan kurangi gerakan.
- **Keyboard**: layar form memakai `keyboardAvoiding` dan
  `keyboardShouldPersistTaps="handled"`.
- **Bahasa**: `lang="id"` untuk konten HTML (PDF).

---

## 11. Batasan Teknis

- Styling memakai NativeWind v4; kelas warna wajib berpasangan light/dark.
- Tidak menambah font kustom, library ikon lain, library komponen UI, atau
  gradient dekoratif.
- Token baru harus ditambahkan di **tiga** tempat: `src/ui/tokens.ts`,
  `tailwind.config.js`, dan tabel di dokumen ini.
- Komponen UI bersama tinggal di `src/ui/` dan diekspor lewat
  `src/ui/index.ts`. Komponen khusus fitur tinggal di folder fiturnya
  (`src/features/<fitur>/`) dan tidak diimpor lintas fitur.
- Logika murni (format uang/tanggal, status metrik) tidak boleh ada di
  komponen; ambil dari `src/lib/`.

---

## 12. Penyimpangan yang Diketahui (utang desain)

Daftar ini jujur tentang kondisi kode saat ini. Perbaiki saat menyentuh file
terkait; jangan meniru polanya untuk kode baru.

| Lokasi | Penyimpangan | Aturan yang benar |
| --- | --- | --- |
| `app/_layout.tsx`, `app/(tabs)/_layout.tsx` | Hex palet ditulis langsung untuk tema navigasi, tab bar, header | Impor `palette`/`darkPalette` dari `src/ui/tokens.ts` |
| `src/ui/Input.tsx` | `placeholderTextColor="#9CA3AF"` (kontras 2.54 di surface) | Pakai `muted` (`#6B6F76` / `#A2A6A0`) |
| `src/ui/Button.tsx`, `Fab.tsx` | Warna spinner/ikon `inverse` ditulis sebagai hex | Turunkan dari token `palette`/`darkPalette` |
| `src/features/dashboard/DashboardScreen.tsx`, `DonutChart.tsx` | Warna slice dan `innerCircleColor` hex langsung; slice tidak berubah di dark mode | Ambil dari token + `useColorScheme` |
| `src/features/tools/ToolsScreen.tsx` | Ikon aksen hex dan chevron `#9CA3AF` | Token `accent`/`muted` |
| `src/features/updates/UpdateDialogs.tsx` | Dialog memakai `rounded-card` dan backdrop `black/50` | Konsisten dengan aturan backdrop (dokumentasikan bila dialog menjadi komponen `src/ui`) |
| `src/ui/SegmentedControl.tsx`, `Badge.tsx` | `rounded-[6px]` sebagai turunan `radius.sm` | Pertimbangkan token radius kecil bila dipakai lebih luas |
| Semua input/tombol | Fokus keyboard belum bergaya eksplisit | Tambahkan state fokus `accent` |
| `src/ui/tokens.ts` | `palette`, `darkPalette`, `radius`, `spacing` diekspor tetapi komponen masih memakai kelas Tailwind | Pertahankan sinkronisasi; jadikan sumber saat membuat komponen baru |
| `src/ui/tokens.ts` | `success` belum dipakai | Pakai untuk status sukses atau hapus saat konsolidasi |
| `src/data/services/backup.ts` | HTML PDF memakai hex palet sendiri (hanya mode terang) | Selaraskan dengan token bila PDF diubah |
| `README.md` | Menyebut shadow khusus sheet; implementasi memakai backdrop + `Modal` | Ikuti implementasi (tanpa shadow) |

---

## 13. Checklist Sebelum Menggabungkan UI

- [ ] Warna hanya dari token; ada pasangan `dark:`; kontras AA terukur.
- [ ] Semua nominal memakai `AppText money`; tidak ada angka uang di `Text`
      polos.
- [ ] Tap target >= 44px; peran, label, dan state aksesibilitas lengkap.
- [ ] Layar berdata memakai `DataState` (loading, kosong, galat).
- [ ] Kartu datar 1px `hairline`, radius `card`, tanpa shadow.
- [ ] Satu `display` per layar; tidak ada `uppercase`/letter-spacing.
- [ ] Aksi destruktif memakai `confirmAction` + `danger`.
- [ ] Teks berbahasa Indonesia sesuai bagian 9.
- [ ] `npm run verify` lulus; uji terang dan gelap.
