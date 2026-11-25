const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatMoney(amount: number): string {
  if (!Number.isFinite(amount)) return idrFormatter.format(0);
  return idrFormatter.format(amount);
}

export function parseAmount(input: string): number {
  const cleaned = input.trim().replace(/[^\d.,-]/g, '');
  if (!cleaned) return 0;

  let normalized = cleaned;
  if (cleaned.includes(',')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else {
    const dotCount = (cleaned.match(/\./g) || []).length;
    const decimals = cleaned.split('.')[1]?.length ?? 0;
    if (dotCount > 1 || (dotCount === 1 && decimals === 3)) {
      normalized = cleaned.replace(/\./g, '');
    }
  }

  const value = Number(normalized);
  return Number.isFinite(value) ? value : 0;
}

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function isPositiveMoney(amount: number): boolean {
  return Number.isFinite(amount) && roundMoney(amount) > 0;
}
