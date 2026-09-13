// Dana non-halal (mis. bunga bank SeaBank yang masuk harian).
// Dicatat agar saldo akun tetap cocok dengan mutasi bank, tapi dikecualikan
// dari income/expense, health score, chart, dan PDF report.
// Backup CSV/JSON tetap mencatat semua transaksi (full audit + restore cocok).
// ponytail: exclusion berbasis string kategori; upgrade ke kolom DB jika
// kategori perlu bisa di-custom user.

export const BUNGA_BANK_CATEGORY = 'Bunga Bank';
export const PURIFIKASI_CATEGORY = 'Purifikasi Bunga';

type TxLike = { category: string };

export function isBungaTx(tx: TxLike): boolean {
  return tx.category === BUNGA_BANK_CATEGORY;
}

export function isPurifikasiTx(tx: TxLike): boolean {
  return tx.category === PURIFIKASI_CATEGORY;
}

export function isNonHalalTx(tx: TxLike): boolean {
  return isBungaTx(tx) || isPurifikasiTx(tx);
}

export function calcPendingPurification(txs: (TxLike & { amount: number })[]): number {
  return txs.reduce((sum, tx) => {
    if (isBungaTx(tx)) return sum + tx.amount;
    if (isPurifikasiTx(tx)) return sum - tx.amount;
    return sum;
  }, 0);
}
