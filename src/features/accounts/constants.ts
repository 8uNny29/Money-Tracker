import type { AccountType } from '@/src/db/types';

export const ACCOUNT_TYPE_OPTIONS: { value: AccountType; label: string }[] = [
  { value: 'cash', label: 'Tunai' },
  { value: 'bank', label: 'Bank' },
  { value: 'ewallet', label: 'E-Wallet' },
  { value: 'investment', label: 'Investasi' },
];

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  cash: 'Tunai',
  bank: 'Bank',
  ewallet: 'E-Wallet',
  investment: 'Investasi',
};

export const ACCOUNT_COLORS = [
  '#0F766E',
  '#B54708',
  '#1D4ED8',
  '#7C3AED',
  '#BE123C',
  '#0E7490',
  '#4D7C0F',
  '#6B6F76',
];
