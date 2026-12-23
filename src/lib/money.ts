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

const digitsFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

const MAX_AMOUNT_DIGITS = 12;

/** Keeps only digits, drops leading zeros, and caps the length. */
export function toAmountDigits(input: string): string {
  const digits = input.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return digits.slice(0, MAX_AMOUNT_DIGITS);
}

/** Formats raw digits for display while typing: '10000' -> '10.000'. */
export function formatAmountInput(digits: string): string {
  if (!digits) return '';
  return digitsFormatter.format(Number(digits));
}

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function isPositiveMoney(amount: number): boolean {
  return Number.isFinite(amount) && roundMoney(amount) > 0;
}
