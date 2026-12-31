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
| `scrim` | `rgba(15,23,42,0.45)` | `rgba(0,0,0,0.6)` | Backdrop sheet/modal (bukan untuk teks) |
| `track` | `#EEF2F8` | `#171E2B` | Track `ProgressBar`, `Switch` |
| `focus` | `#1D4ED8` | `#60A5FA` | Ring fokus input |

Alias semantik (nilai sama dengan status, diberi nama makna): `income` = `success`,
`expense` = `danger`, `transfer` = `accent`. Pakai alias ini di layar agar
hijau selalu berarti pemasukan/sehat, rose pengeluaran/defisit, kobalt aksi/netral.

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
| `heroHighlight` | `rgba(255,255,255,0.14)` | `rgba(255,255,255,0.14)` |
| `heroHighlightSoft` | `rgba(255,255,255,0.08)` | `rgba(255,255,255,0.08)` |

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

Font sistem. Semua teks lewat `AppText`. Skala bernama di `tailwind.config.js`
(`fontSize`) dan `typeScale` di `tokens.ts` — jangan pakai `text-[15px]` mentah.

| Variant | Kelas | Ukuran | Berat | Pakai untuk |
| --- | --- | --- | --- | --- |
| `display` | `text-display font-extrabold` | 34 / 40 | 800 | Nominal utama di `HeroCard` (maks 1 per layar) |
| `title` | `text-title font-bold` | 24 / 32 | 700 | Judul layar, judul sheet |
| `headline` | `text-headline font-bold` | 20 / 26 | 700 | Angka utama di dalam `Card` / `StatTile` |
| `subtitle` | `text-subtitle font-semibold` | 17 / 24 | 600 | Nama entitas, angka ringkasan |
| `body` | `text-body` | 15 / 22 | 400 | Isi baris, label tombol, input |
| `caption` | `text-caption` | 13 / 18 | 400 | Label, hint, tanggal |
| `label` | `text-label font-semibold` | 12 / 16 | 600 | Badge, tab bar |
| `overline` | `text-overline font-semibold uppercase` | 11 / 16, tracking 0.6 | 600 | `PageHeader` overline, `SectionHeader` |

- **Hierarki:** hanya satu `display` per layar dan hanya di `HeroCard`; angka di
  dalam kartu memakai `headline`, bukan `title`. `SectionHeader` memakai
  `overline` agar tidak bersaing dengan judul baris.
- **Warna lewat `tone`**, bukan kelas `text-*` tambahan. `AppText` menerapkan
  warna dari `useThemeColors()` (inline style), sehingga perubahan `tone` tidak
  bergantung pada urutan kelas CSS NativeWind di web.
- `money` wajib untuk semua nominal uang dan persentase.
- Hindari uppercase/letter-spacing di luar `SectionHeader`/overline minimal.
- Tone: `default`, `muted`, `accent`, `success`, `danger`, `warning`,
  `inverse`, `hero*`.

---

## 4. Spacing, Bentuk, Elevasi

Skala 4pt di `spacing` (`tokens.ts`) dan `spacing` (`tailwind.config.js`):
`xxs 2`, `xs 4`, `sm 8`, `stack 12`, `md 16`, `lg 20`, `xl 24`, `xxl 32`, `xxxl 40`.

| Token semantik (`layout`) | Nilai | Pakai untuk |
| --- | --- | --- |
| `gutter` | 20 | Padding layar (`px-gutter`, `Screen`) |
| `cardPad` | 16 | Padding kartu (`p-card`) |
| `sectionGap` | 24 | Jarak antar-section (`mb-section`) |
| `stackGap` | 12 | Jarak di dalam kartu (`gap-stack`) |
| `rowMinHeight` | 56 | Tinggi minimum baris (`min-h-row`) |
| `tapMin` | 44 | Target sentuh minimum (`min-h-tap`) |
| `bottomInset.tabBar` | 112 | Padding bawah layar tab (tab bar mengambang) |
| `bottomInset.fab` | 104 | Padding bawah layar stack dengan FAB |
| `bottomInset.form` | 32 | Padding bawah form / layar tanpa bar |

- **Ritme:** antar-section `mb-section` (24), dalam kartu `gap-stack` (12),
  antar-baris `0` + divider. Jangan mencampur `mb-4` dan `mb-5` untuk hal yang sama.
- **Kartu**: `p-card`, radius `card` (20), border 1px `hairline`.
- **ListGroup**: surface + border hairline; baris `px-card py-3`, min 56px.
- **Radius**: `card 20`, `control 12`, `chip 999`, `sheet 24`.
- **Elevasi**: kartu datar; shadow hanya tab bar mengambang, FAB, dan tombol Catat.
- **Glass**: `GlassSurface` = `BlurView` (native, intensity 24–28) + overlay
  `glass` + border `glassBorder`; di web fallback ke overlay translucent.

### Thumb zone

- Aksi utama selalu di bawah layar di dalam **`BottomActionBar`** (glass sticky,
  hanya sudut atas membulat + border atas, menempel keyboard lewat
  `KeyboardStickyView`, dan pemilik safe-area bawah) — `Screen footer` untuk form
  dan `Sheet footer` untuk bottom sheet.
- FAB diletakkan `bottom: max(insets.bottom, 16) + 8` dan area scroll memakai
  `bottomInset.fab` agar konten terakhir tidak tertutup.
- Tab bar mengambang tetap di bawah; tombol Catat berada di tengah.
- Target sentuh ≥ 44px; baris dapat ditekan ≥ 56px.

---

## 5. Komponen (`src/ui/`)

- **AppText** — variant/tone/money.
- **Button** — `primary` kobalt, `secondary` surface+hairline, `ghost`,
  `danger`; ukuran `sm`/`md`/`lg`; `loading`; press-scale + haptic pada varian solid.
- **PressableScale** — `Pressable` NativeWind dengan feedback tekan statis
  (`active:opacity-80` + `active:scale-[…]` dari `scaleTo`) dan haptic opsional
  (`light`/`selection`); hormati reduced motion.
- **BottomActionBar** — footer glass sticky untuk aksi utama: `rounded-t-sheet`
  + `border-t` saja, menempel keyboard (`KeyboardStickyView`), padding bawah
  `insets.bottom` saat keyboard tertutup dan 12 saat keyboard terbuka; pemilik
  safe-area bawah (dipakai lewat `Screen footer` atau `Sheet footer`).
- **QuickAction** — shortcut glass satu-tap di Beranda (press-scale + haptic).
- **Input / AmountInput** — field `surfaceAlt` border 2px; `AmountInput`
  auto-format ribuan; varian `hero` untuk `/record`.
- **Card / HeroCard** — `Card` solid ber-hairline; `HeroCard` gradien kobalt
  + highlight glass, teks putih.
- **GlassSurface** — permukaan kaca untuk elemen mengambang; `borderClass`
  bisa diubah (mis. `border-t`) tanpa kehilangan `overflow-hidden`.
- **Screen** — `SafeAreaView`; layar scroll + `keyboardAvoiding` memakai
  `KeyboardAwareScrollView` (bottomOffset/extraKeyboardSpace ekstra 88 saat ada
  `footer`); `footer` (mis. `BottomActionBar`) mengurus bottom edge sehingga
  `edges` `'bottom'` dibuang otomatis dan tidak ada KAV pembungkus body; KAV
  hanya dipakai untuk layar non-scroll `keyboardAvoiding`. Mendukung `fab`.
- **Sheet** — modal bottom sheet dengan `KeyboardAvoidingView`, ScrollView yang
  tetap bisa digulir saat keyboard terbuka, dan `footer` sticky opsional;
  padding bawah panel/footer mengikuti `useKeyboardState` (12 saat keyboard
  terbuka, `insets.bottom` saat tertutup).
- **PageHeader / SectionHeader / ListGroup / ListRow** — header & daftar.
- **SegmentedControl** — pill dengan indikator kobalt beranimasi + haptic selection.
- **Badge / FilterChip** — micro-badge tint lembut; chip filter dapat ditekan.
- **ProgressBar** — 6px, tone accent/success/warning/danger, lebar beranimasi.
- **StatTile** — kartu ringkasan kecil, nilai `headline`, `tone` opsional.
- **BudgetBar** — label + persen + badge status + progress tipis.
- **TrendChart** — BarChart gifted-charts, kobalt (masuk) vs rose (keluar),
  label bulan sejajar di bawah grup, `parentWidth` dari lebar layar; animasi
  batang aktif kecuali reduced motion.
- **AppTabBar** — floating glass pill 4 tab (Beranda, Ledger, Planning,
  Laporan) + tombol Catat kobalt di tengah; pill aktif beranimasi; konten di
  atas blur agar tombol tidak terpotong.
- **Fab**, **AccountPicker**, **CategoryPicker**, **DataState**, **states**,
  **confirm**, **useThemeColors**, **tokens**, **motion**, **animated**.
- **Micro-interaction**: `motion.ts` = durasi `fast 120`/`base 180`/`slow 260`,
  spring `damping 18, stiffness 220, mass 0.8`, `pressScale 0.97`. Haptics di
  `src/lib/haptics.ts` (no-op di web): light untuk tombol/FAB/tab, selection
  untuk segmented/chip/bulan, success setelah simpan berhasil, warning saat
  validasi gagal. Semua animasi memakai `useMotionReduced()`.
- **Animated + NativeWind**: komponen Reanimated (`Animated.View`) **tidak boleh**
  menerima `className` dan tidak boleh dibungkus `cssInterop` — di native,
  NativeWind melebur className ke objek `style` yang sama dengan handle
  animated style, lalu Reanimated membuang semua style CSS. Beri style hanya
  lewat prop `style` inline; `className` khusus komponen RN bawaan
  (`View`, `Pressable`, `Text`, dll.).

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

- Tap target >= 44px; baris yang dapat ditekan >= 56px dan memakai `PressableScale`.
- `accessibilityRole`/`accessibilityState` wajib di komponen interaktif.
- Mode gelap otomatis; setiap warna punya pasangan `-light`/`-dark`.
- Token baru ditambahkan di `tokens.ts`, `tailwind.config.js`, dan dokumen ini.
- Logika murni di `src/lib/`; komponen bersama di `src/ui/`.
- `metro.config.js` memakai `inlineRem: 16` agar ukuran native = web.
- Animasi menghormati `useReducedMotion`; haptics aman di web (no-op).
- Warna teks lewat `tone` (inline style) — jangan menambah kelas `text-*` pada
  `AppText`, karena di web kelas dinamis dapat menumpuk dan mengalahkan tone.
