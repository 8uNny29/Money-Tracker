# DESIGN.md — Pakem Desain Money Tracker

Dokumen ini adalah acuan visual dan interaksi untuk seluruh UI Money Tracker.
Sumber kebenaran token ada di kode: `src/ui/tokens.ts` dan `tailwind.config.js`.
Jika dokumen dan kode berbeda, kode menang dan dokumen harus diperbarui.

Arah visual: **Kobalt Command Center** — kanvas porselen dingin, tinta navy,
aksen kobalt elektrik, kartu "vault" gelap terbalik untuk angka utama, kontrol
pill, dan daftar bergrup (grouped list) alih-alih kartu per baris. UX-nya
berpusat pada aksi: bottom nav 4 tab dengan tombol **Catat** di tengah, layar
catat transaksi penuh dengan nominal auto-format, dan beranda yang langsung
menawarkan jalan pintas. Mobile-first: satu kolom penuh, aksi utama dalam
jangkauan jempol.

---

## 1. Prinsip

1. **Mobile-first, satu kolom.** Semua layar dirancang untuk lebar ponsel
   portrait 360–430dp. Tidak ada layout multi-kolom tetap; angka ringkasan
   boleh berdampingan dua kolom, isi utama selalu satu kolom.
2. **Angka adalah bintang.** Nominal utama duduk di kartu vault gelap dengan
   tipografi besar; sisanya tenang dan padat.
3. **Satu aksen.** Kobalt hanya untuk aksi utama, nilai positif/netral pilihan,
   dan status aman. Hijau hanya untuk pemasukan/lunas/tercapai. Merah hanya
   untuk pengeluaran, utang, bahaya, destruktif. Kuning hanya perhatian.
4. **Kontrol berbentuk pill, kontainer bersudut lembut.** Tombol, chip,
   segmented control, dan badge berbentuk kapsul; kartu dan sheet bersudut
   22–26px. Input memakai sudut 14px agar tetap terbaca sebagai field.
5. **Grup, bukan tumpukan kartu.** Baris sejenis digabung dalam satu `ListGroup`
   dengan hairline internal, bukan kartu terpisah per item.
6. **Angka selalu tabular.** Semua nominal uang memakai `AppText money` agar
   digit sejajar.
7. **Bahasa Indonesia, ringkas.** Label benda, tombol kata kerja, pesan galat
   menyebut sebab dan akibat. Tanpa tanda seru, tanpa jargon.
8. **Aksesibel secara default.** Tap target >= 44px, label terbaca screen
   reader, kontras teks >= AA, mode gelap setara dengan mode terang.
9. **Catat dalam satu tarikan.** Tombol Catat selalu di tengah bottom nav;
   layar catat memuat nominal, kategori, dan akun dalam satu gulir tanpa
   pindah halaman. Nominal terformat otomatis saat diketik (`10000` menjadi
   `10.000`) agar jumlah nol tidak perlu dihitung manual.
10. **Ringkas sebelum detail.** Daftar menampilkan inti; detail, riwayat, dan
    aksi destruktif muncul saat baris diketuk (sheet detail atau area
    expand), bukan bertebaran di setiap baris.

---

## 2. Token Warna

Didefinisikan dua kali dan **wajib sinkron**: `palette`/`darkPalette` di
`src/ui/tokens.ts` dan `theme.extend.colors` di `tailwind.config.js`.
Di komponen, pakai kelas Tailwind berpasangan
`bg-surface-light dark:bg-surface-dark`; untuk nilai dinamis (warna ikon,
chart, warna baris) pakai hook `useThemeColors()` dari `src/ui`.

### Palet terang dan gelap

| Token | Light | Dark | Pakai untuk |
| --- | --- | --- | --- |
| `canvas` | `#EEF1F6` | `#090C12` | Latar layar |
| `surface` | `#FFFFFF` | `#131823` | Kartu, list group, sheet, header, tab bar |
| `surfaceAlt` | `#F7F9FC` | `#1A2130` | Input, track segmented, latar badge netral, tombol tutup sheet |
| `ink` | `#0B0F19` | `#F2F5FA` | Teks utama, judul, ikon netral |
| `muted` | `#4C566A` | `#9BA6B8` | Teks sekunder, hint, tanggal, label metrik, ikon non-aktif |
| `hairline` | `#D5DBE6` | `#2B3648` | Border 1px kartu/kontrol, garis pemisah baris |
| `accent` | `#1F44E0` | `#8CA5FF` | Aksi utama, pilihan aktif, progres aman, ikon daftar |
| `accentSoft` | `#DDE5FF` | `#1D2A52` | Latar pilihan/ikon lembut, badge aksen |
| `inverse` | `#FFFFFF` | `#0A0D14` | Teks/ikon di atas bidang solid `accent`/`danger` |
| `success` | `#08705A` | `#4ED9A0` | Pemasukan, lunas, tercapai, piutang |
| `successSoft` | `#D6F4E8` | `#0F3A2C` | Latar ringkasan piutang, badge sukses |
| `danger` | `#C0241A` | `#FF7B72` | Pengeluaran, utang, galat, aksi destruktif |
| `dangerSoft` | `#FFECE9` | `#3D1714` | Latar ringkasan utang, badge bahaya |
| `warning` | `#8A4B04` | `#FFC857` | Perhatian, keinginan, notice purifikasi |
| `warningSoft` | `#FFF4D6` | `#3B2C0B` | Latar badge peringatan |

### Token kartu vault (hero)

Kartu angka utama memakai palet **terbalik** terhadap tema: gelap di mode
terang, terang di mode gelap. Ini pembeda visual utama Kobalt.

| Token | Light (kartu gelap) | Dark (kartu terang) | Pakai untuk |
| --- | --- | --- | --- |
| `hero` | `#0B0F19` | `#F1F4FA` | Latar kartu vault |
| `heroInk` | `#F7F8FC` | `#0B0F19` | Nominal utama, judul di vault |
| `heroMuted` | `#A7B1C4` | `#4C566A` | Label di vault |
| `heroAccent` | `#9DB2FF` | `#1F44E0` | Status "Perlu perhatian" di vault |
| `heroSuccess` | `#5FE3B0` | `#08705A` | Status "Sehat"/"Kondisi baik" di vault |
| `heroDanger` | `#FF9B93` | `#C0241A` | Status "Bahaya" di vault |
| `heroLine` | `#2A3348` | `#D5DBE6` | Hairline pemisah di vault, latar badge status |

### Kontras terukur (WCAG 2.1)

| Pasangan | Light | Dark | Status |
| --- | --- | --- | --- |
| `ink` di `canvas` | 16.91 | 17.91 | AAA |
| `ink` di `surface` | 19.15 | 16.25 | AAA |
| `ink` di `surfaceAlt` | 18.16 | 14.74 | AAA |
| `muted` di `surface` | 7.38 | 7.22 | AAA |
| `muted` di `canvas` | 6.52 | 7.96 | AAA |
| `muted` di `surfaceAlt` | 6.99 | 6.55 | AA |
| `accent` di `surface` | 7.09 | 7.56 | AAA |
| `accent` di `canvas` | 6.26 | 8.33 | AA |
| `inverse` di `accent` | 7.09 | 8.27 | AAA |
| `inverse` di `danger` | 5.99 | 7.71 | AA |
| `success` di `surface` | 6.04 | 9.94 | AA |
| `success` di `successSoft` | 5.17 | 7.07 | AA |
| `danger` di `surface` | 5.99 | 7.04 | AA |
| `danger` di `dangerSoft` | 5.25 | 6.26 | AA |
| `warning` di `surface` | 6.80 | 11.54 | AA |
| `warning` di `warningSoft` | 6.20 | 8.80 | AA |
| `accent` di `accentSoft` | 5.65 | 5.94 | AA |
| `heroInk` di `hero` | 18.04 | 17.38 | AAA |
| `heroMuted` di `hero` | 8.87 | 6.70 | AAA |
| `heroAccent` di `hero` | 9.34 | 6.44 | AA |
| `heroSuccess` di `hero` | 11.95 | 5.48 | AA |
| `heroDanger` di `hero` | 9.45 | 5.43 | AA |
| `inverse` di `hero` | 19.15 | 17.64 | AAA |

Aturan kontras:

- Placeholder input wajib memakai `muted` (dibaca dari `useThemeColors()`),
  bukan hex tetap.
- Jangan menaruh teks `muted` di atas latar lembut berwarna kecuali sudah
  diukur; di atas `accentSoft`/`successSoft`/`dangerSoft`/`warningSoft` pakai
  tone warna yang sama.
- Jangan menambah warna baru tanpa mengukur kontras pasangan light dan dark.

### Warna semantik di layar

| Makna | Tone | Contoh |
| --- | --- | --- |
| Aksi utama, pilihan aktif, transfer | `accent` | tombol Simpan, tab aktif, batang transfer |
| Pemasukan, lunas, tercapai, piutang | `success` | `+Rp 500.000`, badge "Lunas", kartu "Piutang saya" |
| Pengeluaran, utang, nilai negatif, destruktif | `danger` | `-Rp 25.000`, badge "Utang", tombol Hapus |
| Keinginan, perhatian, waspada | `warning` | slice Keinginan, notice bunga belum dibersihkan |
| Netral/sekunder, non-halal, penyesuaian | `muted` | catatan, tanggal, batang transaksi sistem |
| Di luar net worth | `neutral` badge | badge "Di luar net worth" |

Warna slice donut pengeluaran: Kebutuhan -> `accent`, Keinginan -> `warning`,
Belum terkategori -> `muted` (diambil dari `useThemeColors()`).

### Palet warna akun

Pilihan warna akun (`ACCOUNT_COLORS` di
`src/features/accounts/constants.ts`) adalah satu-satunya daftar warna bebas
yang diizinkan, karena nilainya disimpan di database:

`#0F766E`, `#B54708`, `#1D4ED8`, `#7C3AED`, `#BE123C`, `#0E7490`, `#4D7C0F`, `#6B6F76`

Warna akun hanya dipakai sebagai bulatan penanda (10px di picker, 40px di
daftar akun, 32px di form) dengan ikon putih `onColor` di dalamnya. Tidak
pernah dipakai sebagai latar teks.

### Lapisan transparan

- Backdrop sheet dan dialog: `black/50`.
- Jangan memakai opacity pada teks untuk membuat warna baru; gunakan token.

---

## 3. Tipografi

Font sistem perangkat (tanpa font kustom, tanpa `expo-font`). Semua teks lewat
`AppText` (`src/ui/AppText.tsx`).

| Variant | Kelas | Ukuran | Berat | Pakai untuk |
| --- | --- | --- | --- | --- |
| `display` | `text-4xl font-extrabold` | 36 | 800 | Judul layar utama, nominal di kartu vault |
| `title` | `text-2xl font-bold` | 24 | 700 | Judul sheet, judul layar modal/form, persen target |
| `subtitle` | `text-lg font-semibold` | 18 | 600 | Nama akun/utang/target, angka ringkasan |
| `body` | `text-base` | 16 | 400 | Isi baris transaksi, teks kartu, label tombol |
| `caption` | `text-sm` | 14 | 400 | Label metrik, hint, tanggal, catatan, label section |
| `label` | `text-xs font-semibold` | 12 | 600 | Badge |

Aturan:

- Satu layar hanya punya satu `display` sebagai judul. Pengecualian: satu
  angka total utama boleh memakai `display` (total saldo di layar Akun dan
  nominal kekayaan bersih di kartu vault).
- Bobot tambahan hanya `font-medium` (nama baris, label field) dan
  `font-semibold` (angka penting, tombol, label section). Jangan memakai
  `font-bold` di luar `title`/angka tengah donut.
- Nominal uang **wajib** `money` (`fontVariant: ['tabular-nums']`), termasuk
  nominal di ringkasan, persentase, dan progress.
- Dilarang: font monospace dekoratif, `uppercase`, `letterSpacing`, teks
  miring, dan ukuran di luar skala di atas.
- Label section (`SectionHeader`) memakai `caption font-semibold` huruf normal
  (bukan uppercase), diikuti hint `caption muted`.
- Teks panjang dipotong dengan `numberOfLines={1}` hanya untuk nama di baris
  sempit; catatan transaksi boleh membungkus.

Tone `AppText`: `default` (`ink`), `muted`, `accent`, `success`, `danger`,
`warning`, `inverse` (di atas bidang solid), `hero`, `heroMuted`,
`heroAccent`, `heroSuccess`, `heroDanger` (di dalam kartu vault).

---

## 4. Spacing dan Layout (Mobile-first)

Skala (`spacing` di `tokens.ts`, kelipatan 4):

| Token | Nilai | Pakai untuk |
| --- | --- | --- |
| `xs` | 4 | Jarak ikon-teks rapat, `mt-1` |
| `sm` | 8 | `gap-2`, padding dalam kontrol kecil |
| `md` | 16 | Padding kartu, gutter dalam |
| `lg` | 24 | Jarak antar blok besar |
| `xl` | 32 | Padding bawah layar tanpa FAB/aksi sticky |

Aturan layout:

- **Padding layar**: 20 di semua sisi (`contentContainerStyle` ScrollView /
  FlatList, `gutter: 20px` di Tailwind). Layar dengan FAB menambah
  `paddingBottom: 104`; layar scroll tanpa FAB `paddingBottom: 32`.
- **Kartu**: padding 16 (`p-4`), radius `card` (22), jarak antar kartu `gap-3`
  (12).
- **ListGroup**: satu kontainer `surface` radius `card`; baris di dalamnya
  `px-4 py-3`, tinggi minimum 60, dipisah `border-t` hairline 1px. Jangan
  membungkus tiap baris dengan kartu sendiri.
- **Header layar tab**: `PageHeader` — opsional caption overline (bulan/tahun)
  di atas `display`, margin bawah 20. Aksi kanan opsional.
- **Header layar stack**: judul tampil di header native (lihat `app/_layout.tsx`);
  body tidak mengulang judul dengan `PageHeader`/`AppText title`. Layar stack
  memakai `edges={['bottom']}`.
- **Form**: setiap field `mb-4`; label field `caption font-medium mb-2`;
  dikelompokkan dengan `SectionHeader` (mis. "Identitas", "Saldo", "Tampilan");
  tombol aksi akhir `mt-2`; tombol Batal `ghost` `mt-3` di bawahnya.
- **Ringkasan dua kolom**: dua `flex-1` berdampingan `gap-2`/`gap-3` untuk
  Masuk/Keluar, Utang/Piutang, atau net worth/likuid. Tidak lebih dari dua.
- **Aksi cepat**: tiga tile `flex-1` sejajar (`rounded-card`, `surface`,
  ikon bulat 40px + label `caption font-medium`) untuk Pengeluaran, Pemasukan,
  Transfer. Tile tidak memakai shadow.
- **Baris nominal**: angka rata kanan, label kiri; gunakan
  `flex-row justify-between items-baseline`.
- **Layar tab**: `headerShown: false`; judul layar dirender di dalam konten
  lewat `PageHeader`.
- **Layar modal stack** (`accounts/create`, `accounts/edit`, `debts/create`,
  `targets/create`): header native menampilkan judul; konten memakai
  `edges={['bottom']}` tanpa judul ganda di body.
- **Tab bar kustom** (`src/ui/AppTabBar.tsx`, dipasang lewat prop `tabBar`):
  4 tab (Ringkasan, Transaksi, Akun, Lainnya) + tombol **Catat** bulat 56px
  `accent` di tengah yang terangkat 18px dan menuju `/record`. Item aktif: ikon
  `accent` di dalam pill `accentSoft` + label `accent font-semibold`; non-aktif
  `muted`. Tinggi bar 56 + safe-area bawah, latar `surface`, border atas 1px
  `hairline`. Setiap item memakai `Link asChild` sehingga tetap berupa anchor
  di web. Elevasi 6 hanya untuk tombol Catat.
- **FAB**: 64x64, lingkaran penuh, `absolute bottom-6 right-5`, latar `accent`,
  ikon Feather 26 `inverse`. Hanya dipakai di layar stack daftar (Utang,
  Target, Kategori); layar tab memakai tombol Catat di tab bar sebagai aksi
  tambah utama.
- **Sheet**: menempel bawah, `rounded-t-sheet` (26), `maxHeight: 90%`, padding
  horizontal 20, atas 12, bawah `max(safeArea.bottom, 24)`. Ada handle pill
  40x4 di atas, judul `title` kiri, tombol tutup 44x44 bulat `surfaceAlt`
  kanan. Isi sheet di dalam ScrollView.
- **Layar catat (`/record`)**: full-screen modal tanpa header native. Top bar
  berisi tombol tutup bulat 44px + judul `subtitle`; `SegmentedControl` jenis
  (Pengeluaran/Pemasukan/Transfer); `HeroCard` berisi `AmountInput variant="hero"`;
  field sesuai jenis; footer sticky `Button size="lg"` ("Simpan pengeluaran"
  dst.) di atas safe-area bawah. Satu layar, satu gulir.
- **Sheet vs layar**: operasi kontekstual (bayar utang, tambah dana, filter,
  detail transaksi, pilih bulan, sub-kategori) memakai Sheet; mencatat
  transaksi memakai layar penuh `/record`; form entitas penuh (akun, utang
  baru, target baru) memakai layar modal stack.
- **Lebar konten**: mengikuti lebar perangkat; tidak ada max-width khusus.
  Semua target sentuh >= 44px; aksi utama tidak di pojok atas yang sulit
  dijangkau jempol.

---

## 5. Bentuk, Border, Elevasi

| Token | Nilai | Tailwind | Pakai untuk |
| --- | --- | --- | --- |
| `radius.sm` | 10 | `rounded-[10px]` | Kotak centang kecil/ikon kecil |
| `radius.md` | 16 | `rounded-card` | Kartu, list group, dialog, ringkasan dua kolom |
| `radius.lg` | 22 | — | Dicadangkan untuk permukaan besar |
| `radius.full` | 999 | `rounded-chip` | Tombol, segmented control, badge, chip, picker, search |
| — | 14 | `rounded-control` | Input, tombol ikon persegi, tile ikon di list, item picker |
| — | 26 | `rounded-sheet` | Sheet (hanya sudut atas) |
| — | penuh | `rounded-full` | Tombol Catat tab bar, FAB, bulatan akun, progress bar, handle sheet |

- **Border**: kartu dan list group **tanpa border** (dibedakan lewat warna
  `surface` di atas `canvas`). Kontrol memakai border 1px `hairline`
  (tombol secondary, segmented, chip non-aktif, item picker non-aktif). Input
  memakai border 2px: transparan saat diam, `accent` saat fokus, `danger`
  saat galat. Kartu bahaya (restore) memakai border 2px `danger`; notice
  purifikasi memakai border 2px `warning`.
- **Elevasi**: kartu datar **tanpa shadow**. Satu-satunya bayangan adalah
  tombol Catat tengah di tab bar (`elevation: 6` Android), FAB pada layar stack
  (`elevation: 6`), dan backdrop gelap untuk sheet/dialog.
- **Gradien**: tidak dipakai di UI aplikasi (hanya latar splash native).
- **Pemisah**: hairline 1px `hairline`, dipakai di dalam ListGroup, di dalam
  kartu vault (`heroLine`), dan antar baris riwayat.

---

## 6. Komponen

Semua komponen bersama ada di `src/ui/` dan diekspor dari `src/ui/index.ts`.
Layar **tidak boleh** menyalin ulang gaya komponen ini dengan kelas Tailwind
mentah; ubah komponennya bila perlu varian baru.

### AppText
Variant dan tone di bagian Tipografi. `money` untuk semua angka uang.

### Button (`src/ui/Button.tsx`)
- Variant: `primary` (solid `accent`, teks `inverse`), `secondary` (latar
  `surface`, border 1px `hairline`, teks `ink`), `ghost` (transparan, teks
  `ink`), `danger` (solid `danger`, teks `inverse`).
- Ukuran: `md` (padding horizontal 20), `sm` (padding horizontal 16, untuk
  tombol di dalam baris list/aksi sekunder), `lg` (padding horizontal 24,
  tinggi minimum 52, untuk aksi utama layar catat). Tinggi minimum 44, radius
  `control`, teks `body font-semibold`, satu baris.
- State: normal, ditekan (`active:opacity-80`, ghost `active:opacity-60`),
  nonaktif (`opacity-50`), loading (spinner + teks, tombol nonaktif).
- `textTone="danger"` opsional untuk mewarnai label (mis. hapus pada tombol
  ghost memakai `textTone="danger"`).
- `accessibilityRole="button"`, `accessibilityLabel` = judul,
  `accessibilityState={{ disabled, busy }}`.
- Tombol destruktif memakai `danger`; konfirmasi tetap lewat `confirmAction`.
- Tombol aksi berdampingan memakai `flex-1` dan `gap-2`/`gap-3`.

### Input (`src/ui/Input.tsx`)
- Label di atas (`caption font-medium`), field `min-h-[48px]`, radius
  `control`, border 2px (transparan / `accent` fokus / `danger` galat), padding
  16/12, latar `surfaceAlt`, teks `ink`, placeholder `muted`.
- `icon` opsional (Feather, 18, `muted`) di kiri untuk input pencarian.
- Hint di bawah (`caption muted`), galat di bawah (`caption danger`). Galat
  menggantikan hint.
- Fokus dilacak lewat state `onFocus`/`onBlur`; border berubah ke `accent`.
- `accessibilityLabel` diambil dari label; placeholder contoh singkat
  ("Contoh: Dompet", "0", "YYYY-MM-DD (opsional)").
- Input tanggal berupa teks ISO `YYYY-MM-DD` (belum ada date picker native).

### AmountInput (`src/ui/AmountInput.tsx`)
- Input nominal dengan **auto-format ribuan saat mengetik**: `10000` tampil
  `10.000`. `value` selalu digit mentah; `onChange(digits)` mengembalikan
  digit saja. Logika murni di `toAmountDigits`/`formatAmountInput`
  (`src/lib/money.ts`, diuji).
- Aturan: hanya digit, nol di depan dibuang, maksimum 12 digit.
- Varian `field` (dipakai semua form: akun, utang, bayar utang, target):
  sama dengan `Input` plus prefix `Rp` `muted`.
- Varian `hero` (di dalam `HeroCard` layar catat): label `heroMuted`, prefix
  `Rp` 24px `heroMuted`, teks 36px/800 `tabular-nums` warna `heroInk`,
  placeholder `heroMuted`, galat `heroDanger`.
- Mendukung `label`, `hint`, `error`, `autoFocus`.

### Card dan HeroCard (`src/ui/Card.tsx`)
- `Card`: latar `surface`, radius `card`, padding 16, tanpa border/shadow.
  Boleh menerima border warna untuk notice/restore.
- `HeroCard`: kartu vault `bg-hero-bg-*`, padding 20, radius `card`. Dipakai
  untuk angka utama: kekayaan bersih (Ringkasan), total saldo (Akun), dan
  nominal (layar catat). Struktur: label `heroMuted` + badge status -> nominal
  `display hero money` -> hairline `heroLine` -> dua kolom `caption heroMuted`
  + nilai `subtitle`. Maksimal satu `HeroCard` per layar.

### PageHeader (`src/ui/PageHeader.tsx`)
Judul layar: overline `caption muted` opsional, judul `display`, aksi kanan
opsional. Margin bawah 20. Semua layar tab memakai ini.

### SectionHeader (`src/ui/SectionHeader.tsx`)
Label section `caption font-semibold` (bukan uppercase) + hint `caption
muted` opsional, padding horizontal 4, margin bawah 8. Tidak ada hairline di
bawah judul; pemisah dilakukan oleh ListGroup.

### ListGroup dan ListRow (`src/ui/List.tsx`)
- `ListGroup`: kontainer `surface` radius `card` overflow hidden. Satu grup =
  satu topik.
- `ListRow`: baris 60px: tile ikon 40x40 `rounded-control` berlatar
  `accentSoft` (atau `dangerSoft` untuk `destructive`), judul `body
  font-medium`, subtitle `caption muted`, trailing opsional (nilai, tombol,
  chevron). `divider` menambah border bawah hairline. Jika `onPress` ada,
  baris menjadi `Pressable` dengan peran tombol dan label = judul.

### AppTabBar (`src/ui/AppTabBar.tsx`)
Bottom nav kustom yang dipasang lewat `tabBar` pada `Tabs` di
`app/(tabs)/_layout.tsx`. Empat tab (Ringkasan `pie-chart`, Transaksi `list`,
Akun `credit-card`, Lainnya `grid`) mengapit tombol **Catat** bulat 56px
`accent` di tengah (ikon `plus` `inverse`, label "Catat", `accessibilityLabel`
"Catat transaksi", `marginTop: -18`, elevasi 6) yang menuju `/record`.

- Item tab adalah `Link href asChild` -> `Pressable` dengan
  `accessibilityRole="tab"` dan `accessibilityState.selected`; di web tetap
  menjadi anchor dengan `href` asli.
- Ikon 20px; item aktif menampilkan ikon `accent` di dalam pill 48x28
  `accentSoft` dan label `label accent font-semibold`; non-aktif `muted`.
- Tinggi item minimum 56; bar memakai `surface`, border atas 1px `hairline`,
  padding bawah `max(insets.bottom, 8)`.
- Hanya dirender di dalam grup `(tabs)`; layar stack tidak menampilkan tab
  bar.

### Screen (`src/ui/Screen.tsx`)
Pembungkus semua layar: latar `canvas`, SafeAreaView (`edges` default
`['top']`), opsi `scroll`, `keyboardAvoiding`, dan slot `fab`. Konten scroll
padding 20, `showsVerticalScrollIndicator={false}`. Layar modal stack memakai
`edges={['bottom']}`.

### SegmentedControl (`src/ui/SegmentedControl.tsx`)
Pilihan tunggal horizontal berbentuk pill (`accessibilityRole="tab"`,
`accessibilityState.selected`). Wadah `surfaceAlt` + border 1px `hairline` +
radius penuh + padding 4. Item aktif solid `accent` dengan teks `inverse
font-semibold`; non-aktif teks `muted`. Tinggi item minimum 44. Maksimal 4
opsi dalam satu baris; lebih dari itu pakai sheet filter atau picker.

### Sheet (`src/ui/Sheet.tsx`)
Modal bottom sheet. Handle pill di atas, judul `title`, tombol tutup bulat
44px. Backdrop `black/50`, panel `surface`, `rounded-t-sheet`,
`animationType="slide"`. Selalu punya aksi utama di akhir isi.

### Badge (`src/ui/Badge.tsx`)
Label kecil `label` (12px semibold), radius penuh (`rounded-chip`), padding
10/4. Tone: `neutral` (`surfaceAlt` + teks `muted`), `accent`, `success`,
`danger`, `warning` (latar soft + teks tone yang sama). Badge hanya untuk
informasi yang belum tertulis di judul — jangan mengulang teks judul.

### ProgressBar (`src/ui/ProgressBar.tsx`)
Track `surfaceAlt` tinggi 10, radius penuh, isi `accent`/`success`/`warning`/
`danger`, `accessibilityRole="progressbar"` dengan nilai 0–100. Nilai
di-clamp 0–100. Selalu sertakan angka persentase/nominal di dekatnya.

### Fab (`src/ui/Fab.tsx`)
Tombol bulat 64px di kanan bawah untuk aksi tambah utama layar stack daftar
(Utang, Target, Kategori). Ikon Feather default `plus`, label aksesibel wajib.
Tidak dipakai di layar tab (tombol Catat di tab bar menggantikan peran ini)
maupun layar form.

### AccountPicker (`src/ui/AccountPicker.tsx`)
Dua tata letak:
- `layout="list"` (default, dipakai sheet bayar utang): daftar radio vertikal:
  bulatan warna akun 32px, nama, saldo `money` muted. Item aktif `accentSoft`
  + border 2px `accent`; non-aktif border 2px `hairline` + latar `surface`.
  Tinggi item minimum 52.
- `layout="chips"` (dipakai layar catat): chip pill membungkus
  (`flex-row flex-wrap gap-2`) berisi titik warna akun 20px + nama; aktif solid
  `accent` + teks `inverse`. Tinggi minimum 44.

Bila kosong, tampilkan caption "Belum ada akun yang bisa dipilih.".

### CategoryPicker (`src/ui/CategoryPicker.tsx`)
Chip radio pill yang membungkus (`flex-row flex-wrap gap-2`). Tinggi minimum
44, padding 16/8, border 1px `hairline` + latar `surface`; aktif solid
`accent` + teks `inverse`. Mendukung `label` dan `emptyLabel`.

### State: DataState, LoadingState, EmptyState, ErrorState (`src/ui/states.tsx`, `DataState.tsx`)
Semua layar berdata wajib memakai `DataState`:
- `loading`: spinner + "Memuat data..." (`LoadingState`).
- `error`: judul "Terjadi kesalahan", pesan, tombol "Coba lagi" secondary
  (`ErrorState`).
- `empty`: ikon bulat `accentSoft` dengan ikon Feather (`icon`, default `plus`),
  judul `subtitle`, hint `caption muted`, satu tombol aksi utama (`EmptyState`).
- `emptyTitle` selalu diisi; hint menjelaskan langkah berikutnya, bukan
  sekadar "tidak ada data".
- Spinner memakai `useThemeColors()` (`accent`) agar kontras di kedua mode.

### Konfirmasi dan notifikasi (`src/ui/confirm.ts`)
- `confirmAction`: Alert native. Judul kata benda/aksi singkat, pesan
  menyebut akibat (mis. "Saldo akun akan menyesuaikan otomatis."), label
  konfirmasi kata kerja ("Hapus", "Restore", "Batalkan"), `destructive: true`
  untuk hapus/restore/undo. Label batal default "Batal".
- `notify`: Alert informasi untuk hasil sukses/gagal dan validasi. Judul
  singkat, pesan sebab + akibat. Tidak ada toast/snackbar kustom.

### DonutChart (`src/features/dashboard/DonutChart.tsx`)
Donut pengeluaran: radius 90, inner 60, warna inner mengikuti `surface` dari
`useThemeColors()`. Tengah: label `caption muted` + nilai `body bold money`.
Legenda di bawah: titik warna 10px, label `caption`, persentase `caption muted
money`. Kosong: caption "Belum ada pengeluaran bulan ini.".

### Ikon
Hanya `Feather` dari `@expo/vector-icons`. Ukuran 16–18 (aksi di baris),
20 (daftar/tab), 26 (FAB/tombol Catat), 22–26 (ilustrasi empty state). Warna
ikon dari `useThemeColors()`: `accent` untuk tile aksi, `muted` untuk
chevron/hapus netral, `danger` untuk hapus, `inverse` di atas bidang solid,
`onColor` (putih) di atas bulatan warna akun. Tombol berikon wajib punya
`accessibilityLabel`.

### Hook `useThemeColors()` (`src/ui/useThemeColors.ts`)
Mengembalikan `palette` atau `darkPalette` sesuai skema warna. Wajib dipakai
untuk semua nilai warna yang tidak bisa berupa kelas Tailwind: warna ikon,
warna slice chart, warna baris transaksi, placeholder, spinner, `innerCircle`.

---

## 7. Pola Layar

### Navigasi dan informasi
- **Tab** (`app/(tabs)`): Ringkasan (`/`), Transaksi (`/transactions`), Akun
  (`/accounts`), Lainnya (`/more`) + tombol Catat tengah (`/record`).
- **Stack** (header native): `/debts` (Utang & Piutang), `/targets`,
  `/categories`, `/export`, `/accounts/create`, `/accounts/edit`,
  `/debts/create`, `/targets/create`.
- **Layar penuh** (`presentation: 'fullScreenModal'`, tanpa header): `/record`
  (catat transaksi; menerima `?mode=expense|income|transfer`).

### Susunan tiap layar

| Layar | Susunan wajib (atas ke bawah) |
| --- | --- |
| Ringkasan (Dashboard) | `PageHeader` (overline bulan + "Ringkasan") -> `HeroCard` kekayaan bersih + aset likuid + status -> 3 tile aksi cepat (Pengeluaran, Pemasukan, Transfer -> `/record`) -> `SectionHeader` "Arus kas" + 2 kartu Masuk/Keluar (tekan -> `/transactions`) -> notice purifikasi (bila ada) -> `SectionHeader` "Metrik kunci" + `ListGroup` 3 progress -> `SectionHeader` "Pengeluaran" + kartu donut -> `ListGroup` rincian Kebutuhan/Keinginan/Sisa |
| Transaksi | `PageHeader` "Transaksi" -> MonthSwitcher pill `< Bulan ▾ >` (tap bulan = Sheet pemilih tahun + grid 3 kolom + "Bulan ini") -> 2 kartu ringkasan Masuk/Keluar -> Input cari (ikon `search`) -> SegmentedControl Semua/Masuk/Keluar + tombol filter bulat (ikon `sliders`, aktif = solid `accent`) -> daftar per tanggal: heading `caption muted` + `ListGroup` baris transaksi (batang warna 6px, judul + badge, akun · catatan, nominal; tekan = `TransactionDetailSheet`) -> tanpa FAB (tombol Catat di tab bar) |
| Catat transaksi (`/record`) | top bar (tutup bulat + "Catat transaksi") -> SegmentedControl Pengeluaran/Pemasukan/Transfer -> `HeroCard` + `AmountInput hero` (auto-format) -> (pengeluaran) SegmentedControl Kebutuhan/Keinginan -> baris `Switch` "Bunga / dana non-halal" + kategori otomatis -> `CategoryPicker` -> `AccountPicker chips` -> Input Catatan; (transfer) `AccountPicker chips` Dari/Ke + saldo tersedia -> Input Catatan -> footer sticky `Button size="lg"` "Simpan pengeluaran/pemasukan/transfer". Validasi inline di bawah field |
| Akun | `PageHeader` "Akun" -> `HeroCard` total saldo + jumlah akun -> 2 tombol (Transfer -> `/record?mode=transfer`, Tambah akun) -> `SectionHeader` "Daftar akun" -> `ListGroup` baris akun (bulatan warna + ikon, nama + badge, jenis, saldo, chevron; tekan = `/accounts/edit`) |
| Lainnya | `PageHeader` "Lainnya" -> `SectionHeader` "Keuangan" + `ListGroup` 3 `ListRow` (Utang & Piutang, Target tabungan, Kategori) -> `SectionHeader` "Data" + `ListGroup` 1 `ListRow` (Ekspor & cadangan) -> caption "Semua data tersimpan lokal di perangkat ini." |
| Utang & Piutang (stack) | 2 kartu ringkasan (`dangerSoft` / `successSoft`) -> SegmentedControl filter -> daftar kartu utang (header tekan = expand: nama + badge arah + Lunas, jatuh tempo, catatan, sisa/dari, progress; area expand: riwayat pembayaran + Batalkan + Hapus catatan; tombol Bayar/Terima selalu terlihat saat belum lunas) -> FAB |
| Target tabungan (stack) | kartu target (nama, badge jenis/tercapai, persen `title`, progress, terkumpul/target, Tambah dana + ikon hapus) -> FAB; tambah dana lewat Sheet |
| Kategori (stack) | SegmentedControl Kebutuhan/Keinginan -> `ListGroup` baris kategori (tekan = ubah, ikon hapus kanan) -> FAB; tambah/ubah lewat Sheet |
| Ekspor & cadangan (stack) | caption pengantar -> `SectionHeader` "Ekspor" + `ListGroup` 2 `ListRow` dengan tombol aksi (`sm`) -> `SectionHeader` "Backup" + `ListGroup` 1 `ListRow` dengan tombol aksi -> (native) `SectionHeader` "Google Drive" + `ListGroup` status akun/aksi backup/restore + caption scope -> `Card` border 2px `danger` untuk Restore |

Detail transaksi (`TransactionDetailSheet`): nominal `display` ber-tone,
judul + badge, kotak `surfaceAlt` berisi Jenis, Akun, Tanggal, Catatan; tombol
"Hapus transaksi" `danger` + "Tutup" `ghost`. Hapus tetap lewat
`confirmAction`.

Form modal (`Tambah/Ubah akun`, `Catatan utang`, `Target baru`) — judul dari
header native: `SectionHeader` per kelompok -> field berurutan (`AmountInput`
untuk nominal) -> tombol Simpan (`loading` saat proses) -> tombol Batal `ghost`.
Validasi gagal memakai `notify`; validasi per-field di `/record` memakai galat
inline (`error` pada `AmountInput`/`Input`).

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
  yang harus diisi. Di layar catat `/record`, galat tampil inline di bawah
  field (nominal, kategori, akun) dan hilang saat field disentuh.
- **Kejadian domain non-halal**: baris `Switch` "Bunga / dana non-halal" di
  layar catat (native `Switch`, track aktif `accent`); saat aktif, kategori
  otomatis ditampilkan di kotak `accentSoft` dan picker kategori disembunyikan.
- **Dihapus pada redesign UX**: `QuickAddSheet`, `TransferSheet`, `ToolsScreen`
  dan rute tab `debts`/`tools`. Pencatatan dan transfer kini lewat layar penuh
  `/record`; Utang & Piutang, Target, Kategori, dan Ekspor dibuka dari tab
  Lainnya (`/more`) sebagai layar stack. Hapus transaksi pindah ke
  `TransactionDetailSheet`, hapus akun ke layar Ubah akun, hapus utang ke area
  expand kartu.

---

## 9. Format Angka, Tanggal, dan Teks

- **Uang**: `formatMoney` (Intl `id-ID`, IDR, tanpa desimal) -> `Rp 1.250.000`.
  Nilai negatif di tampilan transaksi ditulis manual dengan prefix `-` dan
  `Math.abs`; pemasukan memakai `+`. Warna mengikuti tone, bukan tanda saja.
- **Input nominal**: `AmountInput` menampilkan ribuan otomatis saat diketik
  (`10000` -> `10.000`); `value` di state berupa digit mentah. `parseAmount`
  menerima format Indonesia; placeholder `0`.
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
  Baris transaksi/akun yang dapat ditekan memakai `min-h` >= 56 dan
  `active:opacity-70`; tombol Catat di tab bar 56x56.
- **Peran dan state**: `accessibilityRole` (`button`, `radio`, `tab`,
  `progressbar`) dan `accessibilityState` (`selected`, `disabled`, `busy`)
  wajib di komponen interaktif. Tab bar memakai `role="tab"` + `selected`;
  tombol Catat tengah memakai label "Catat transaksi".
- **Label**: tombol ikon/FAB punya `accessibilityLabel`; `TextInput` mewarisi
  `accessibilityLabel` dari `label`; picker menyebut nama + saldo.
- **Fokus**: input menampilkan border `accent` saat fokus. Elemen interaktif
  lain harus menampilkan fokus yang terlihat saat dinavigasi keyboard/web.
- **Mode gelap**: otomatis lewat `useColorScheme()`; setiap warna baru wajib
  punya pasangan `-light` dan `-dark`. Kartu vault terbalik otomatis.
- **Motion**: hanya transisi sheet/modal bawaan dan umpan balik tekan
  (`active:opacity`). Tidak ada animasi dekoratif, parallax, atau auto-carousel.
  Jika menambah animasi, gunakan `react-native-reanimated` dan hormati
  pengaturan kurangi gerakan.
- **Keyboard**: layar form memakai `keyboardAvoiding` dan
  `keyboardShouldPersistTaps="handled"`. Layar catat memakai
  `KeyboardAvoidingView` dengan footer simpan sticky di atas safe-area bawah.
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
| `src/features/transactions/TransactionsScreen.tsx` | Tombol filter memakai `bg-accent-light` untuk aktif dan ikon `inverse`; di mode terang teks/ikon putih di atas kobalt sudah AA | Pertahankan; jangan ganti ke `accentSoft` |
| `src/ui/Input.tsx` | `bg-surfaceAlt` untuk field, bukan `surface` | Disengaja agar field terbaca di dalam sheet/kartu |
| `src/ui/AppTabBar.tsx` | Tombol Catat memakai `marginTop: -18` agar terangkat di atas bar; nilai inline karena bergantung tinggi tombol | Pertahankan selama tombol 56px dan bar 56px; jadikan token bila ukuran berubah |
| `src/features/record/RecordScreen.tsx` | Tombol simpan `disabled` tidak dipakai; validasi baru tampil setelah tombol ditekan | Disengaja agar pengguna tidak melihat galat sebelum mengisi; pertahankan galat inline |
| `src/features/dashboard/DashboardScreen.tsx` | Tile aksi cepat & kartu arus kas memakai `Pressable` langsung (bukan `ListRow`) karena tata letaknya grid | Boleh untuk tile/aksi cepat; baris daftar tetap `ListGroup`/`ListRow` |
| `src/features/debts/DebtsScreen.tsx` | Tombol hapus catatan berada di area expand, bukan di header kartu | Disengaja agar aksi destruktif tidak berdampingan dengan aksi utama |
| `src/data/services/backup.ts` | HTML PDF memakai hex palet lama (`#F7F5F0`, `#E3DFD6`, `#17181A`) | Selaraskan dengan token Kobalt bila PDF diubah |
| `app.json` | Warna splash masih `#ffffff` | Sesuaikan dengan `canvas` bila splash diubah |
| `src/ui/tokens.ts` | `radius.lg` (22) belum dipakai karena `card` sudah 22 | Gunakan `rounded-card` untuk kartu; `radius.lg` dicadangkan |
| `README.md` | Masih menyebut gaya "Calm Ledger" dan token lama | Perbarui saat README disunting |
| `docs/REFACTOR_PLAN.md` | Bagian design system masih menggambarkan Calm Ledger | Dokumen sejarah; acuan desain kini `DESIGN.md` |

---

## 13. Checklist Sebelum Menggabungkan UI

- [ ] Warna hanya dari token; ada pasangan `dark:`; kontras AA terukur.
- [ ] Nilai warna dinamis (ikon, chart, baris) diambil dari `useThemeColors()`.
- [ ] Semua nominal memakai `AppText money`; input nominal memakai `AmountInput`.
- [ ] Tap target >= 44px; peran, label, dan state aksesibilitas lengkap.
- [ ] Layar berdata memakai `DataState` (loading, kosong, galat).
- [ ] Baris sejenis memakai `ListGroup` + `ListRow`, bukan kartu per baris.
- [ ] Maksimal satu `HeroCard` per layar; kartu lain datar tanpa shadow.
- [ ] Satu `display` per layar; tidak ada `uppercase`/letter-spacing.
- [ ] Aksi destruktif memakai `confirmAction` + `danger`.
- [ ] Layar tab memakai `PageHeader`; layar stack tidak mengulang judul.
- [ ] Navigasi baru lewat tab bar (`AppTabBar`) / stack sesuai bagian 7.
- [ ] Teks berbahasa Indonesia sesuai bagian 9.
- [ ] `npm run verify` lulus; uji terang dan gelap di lebar 360–430dp.
