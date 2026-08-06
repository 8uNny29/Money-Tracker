# UI Audit Checklist — Money Tracker App

## Test Environment
- [ ] Metro bundler running (`npx expo start --clear`)
- [ ] Device/emulator connected & app loaded
- [ ] Test both Light & Dark mode

---

## Tab 1: Dashboard
- [ ] Health status badge visible (color: green/yellow/red)
- [ ] Net Worth & Liquid Assets cards tidak overlap
- [ ] Key Metrics progress bars (Savings Rate, Emergency Fund, Debt Ratio) tampil penuh
- [ ] Bar chart (Income vs Expense) tidak terpotong, label visible
- [ ] Donut chart (Expense Breakdown) tidak overflow, legend rapi
- [ ] Refresh button berfungsi
- [ ] Scroll ke bawah lancar, tidak ada konten tertutup

## Tab 2: Transactions
- [ ] Summary card (Income/Expense/Net) tampil penuh
- [ ] Filter buttons (All/Income/Expense) responsif
- [ ] FlatList scroll sampai item terakhir, tidak tertutup FAB
- [ ] FAB (+ button) posisi bottom-right, tidak overlap item
- [ ] Quick Add modal: keyboard tidak tutup input amount/category
- [ ] Quick Add modal: scroll form sampai tombol "Save Transaction"
- [ ] Setelah add transaction: modal tutup, list refresh, saldo akun update

## Tab 3: Accounts
- [ ] Account list scroll penuh, tidak tertutup tombol "Add Account"
- [ ] Edit account: modal tampil, data ter-load
- [ ] Delete account: alert validasi muncul (jika ada transaksi)
- [ ] Color picker & type selector responsif
- [ ] Empty state (inbox icon) ter-center

## Tab 4: Bills
- [ ] Filter Unpaid/All berfungsi
- [ ] Checkbox toggle paid status instant update
- [ ] List scroll penuh, tidak tertutup tombol "Add Bill"
- [ ] Create Bill modal: kategori wrap dengan baik, tidak overflow
- [ ] Due date input (1-31) validasi

## Tab 5: Debts
- [ ] Summary cards (Total Utang/Piutang) tampil
- [ ] Filter All/Utang/Piutang berfungsi
- [ ] Badge warna (merah/hijau) kontras dengan background
- [ ] Checkbox toggle settled status
- [ ] List scroll penuh

## Tab 6: Tools
- [ ] 3 tool cards tampil penuh (Calculator, Targets, Export)
- [ ] Tap navigasi ke screen yang benar

---

## Calculator Screen
- [ ] Input Monthly Income responsif
- [ ] Quick Presets button (50/30/20, 70/20/10, 60/20/20) apply nilai
- [ ] Custom slider input (Needs/Wants/Savings) update progress bar
- [ ] Total validation (hijau jika 100%, merah jika bukan)
- [ ] Result cards (Needs/Wants/Savings) tampil dengan nilai currency
- [ ] Scroll form lancar

## Targets Screen
- [ ] Progress bar per target tampil (warna hijau jika complete)
- [ ] Badge kategori (Emergency Fund/Purchase/Investment) tampil
- [ ] "Add Funds" button buka modal (bukan crash Alert.prompt)
- [ ] Modal Add Funds: keyboard tidak tutup input, tombol Cancel/Add visible
- [ ] Setelah add funds: modal tutup, progress bar update
- [ ] "Target Reached!" badge muncul jika progress >= 100%
- [ ] Create Target modal: kategori pilihan responsif

## Export Screen
- [ ] 3 export cards (CSV/JSON/PDF) tampil
- [ ] Tap CSV: sharing sheet muncul (Android) atau file tersimpan
- [ ] Tap JSON: backup file ter-generate & bisa di-share
- [ ] Tap PDF: PDF ter-generate dengan tabel rapi, bisa di-share
- [ ] Loading indicator muncul saat processing

---

## Cross-Cutting (All Screens)
- [ ] Status bar tidak overlap konten (safe-area top berfungsi)
- [ ] Navigation bar/home indicator tidak overlap konten (safe-area bottom)
- [ ] Tab bar tampil penuh, icon tidak terpotong
- [ ] Dark mode: semua text readable, card contrast cukup
- [ ] Keyboard muncul: input tidak tertutup (KeyboardAvoidingView)
- [ ] Scroll: semua screen bisa scroll sampai akhir
- [ ] Font size consistent, tidak ada text overflow

---

## Bug Log (isi saat menemukan bug)
| Screen | Issue | Expected | Actual | Priority |
|--------|-------|----------|--------|----------|
|        |       |          |        |          |

---

## Final Validation
- [ ] Semua checklist di atas passed
- [ ] Bug log kosong atau semua bug priority low
- [ ] Ready untuk APK build