// Currency & Date Formatting Utilities

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateShort(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function getTodayISO(): string {
  return new Date().toISOString();
}

export function getMonthRangeISO(offsetMonths: number = 0): { start: string; end: string; year: number; month: number } {
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth() + offsetMonths, 1);
  return {
    start: new Date(base.getFullYear(), base.getMonth(), 1).toISOString(),
    end: new Date(base.getFullYear(), base.getMonth() + 1, 0, 23, 59, 59).toISOString(),
    year: base.getFullYear(),
    month: base.getMonth(),
  };
}

export function getMonthStartISO(): string {
  return getMonthRangeISO(0).start;
}

export function getMonthEndISO(): string {
  return getMonthRangeISO(0).end;
}

export function formatMonthYear(year: number, month: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month, 1));
}

// Daftar bulan ke belakang untuk month picker (offset 0 = bulan ini).
// ponytail: cukup 12 bulan; tambah pencarian tahun kalau riwayat > 1 tahun.
export function getPastMonths(count: number = 12): { offset: number; year: number; month: number; label: string }[] {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return {
      offset: -i,
      year: d.getFullYear(),
      month: d.getMonth(),
      label: formatMonthYear(d.getFullYear(), d.getMonth()),
    };
  });
}

export function groupTransactionsByDate<T extends { date: string }>(transactions: T[]): Record<string, T[]> {
  return transactions.reduce((groups, tx) => {
    const date = tx.date.split('T')[0]; // Get YYYY-MM-DD
    if (!groups[date]) groups[date] = [];
    groups[date].push(tx);
    return groups;
  }, {} as Record<string, T[]>);
}
