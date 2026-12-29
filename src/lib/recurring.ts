import type { RecurringFrequency } from '../db/types';
import { toISODate } from './date';

function parseISO(iso: string): Date {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/**
 * Computes the next occurrence after `currentISO`.
 * Monthly rules clamp to the end of shorter months. When `anchorDay` is given
 * (the rule's original day-of-month), it is preserved across short months:
 * 31 Jan -> 28 Feb -> 31 Mar.
 */
export function nextDueDate(
  currentISO: string,
  frequency: RecurringFrequency,
  anchorDay?: number | null
): string {
  const date = parseISO(currentISO);
  if (frequency === 'weekly') {
    date.setDate(date.getDate() + 7);
    return toISODate(date);
  }
  const day = anchorDay && anchorDay >= 1 && anchorDay <= 31 ? anchorDay : date.getDate();
  const nextMonth = date.getMonth() + 1;
  const nextYear = date.getFullYear() + Math.floor(nextMonth / 12);
  const monthIndex = nextMonth % 12;
  const clampedDay = Math.min(day, daysInMonth(nextYear, monthIndex));
  return toISODate(new Date(nextYear, monthIndex, clampedDay));
}

export function addDays(iso: string, days: number): string {
  const date = parseISO(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

/** Whole days from `fromISO` to `toISO` (negative when in the past). */
export function daysBetween(fromISO: string, toISO: string): number {
  const from = parseISO(fromISO);
  const to = parseISO(toISO);
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}

export function isDueWithinDays(dueOn: string, days: number, today: string): boolean {
  const diff = daysBetween(today, dueOn);
  return diff <= days;
}

export type DueRule = {
  id: string;
  name: string;
  kind: 'income' | 'expense';
  amount: number;
  frequency: RecurringFrequency;
  nextDueOn: string;
  isActive: boolean;
};

export type DueDebt = {
  id: string;
  personName: string;
  direction: 'owed_by_me' | 'owed_to_me';
  remaining: number;
  dueOn: string | null;
  settledAt: string | null;
};

export type DueItem = {
  key: string;
  source: 'recurring' | 'debt';
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  dueOn: string;
  daysLeft: number;
  overdue: boolean;
  kind: 'income' | 'expense';
};

/**
 * Collects recurring rules and open debts that are due within `withinDays`
 * (including overdue items). Sorted by nearest due date first.
 */
export function collectDueItems(
  rules: DueRule[],
  debts: DueDebt[],
  today: string,
  withinDays = 7
): DueItem[] {
  const items: DueItem[] = [];

  for (const rule of rules) {
    if (!rule.isActive) continue;
    if (!isDueWithinDays(rule.nextDueOn, withinDays, today)) continue;
    const daysLeft = daysBetween(today, rule.nextDueOn);
    items.push({
      key: `recurring:${rule.id}`,
      source: 'recurring',
      id: rule.id,
      title: rule.name,
      subtitle: rule.frequency === 'monthly' ? 'Jadwal rutin bulanan' : 'Jadwal rutin mingguan',
      amount: rule.amount,
      dueOn: rule.nextDueOn,
      daysLeft,
      overdue: daysLeft < 0,
      kind: rule.kind,
    });
  }

  for (const debt of debts) {
    if (debt.settledAt || !debt.dueOn) continue;
    if (!isDueWithinDays(debt.dueOn, withinDays, today)) continue;
    const daysLeft = daysBetween(today, debt.dueOn);
    items.push({
      key: `debt:${debt.id}`,
      source: 'debt',
      id: debt.id,
      title: debt.personName,
      subtitle: debt.direction === 'owed_by_me' ? 'Utang jatuh tempo' : 'Piutang jatuh tempo',
      amount: debt.remaining,
      dueOn: debt.dueOn,
      daysLeft,
      overdue: daysLeft < 0,
      kind: debt.direction === 'owed_by_me' ? 'expense' : 'income',
    });
  }

  return items.sort((a, b) => (a.dueOn < b.dueOn ? -1 : a.dueOn > b.dueOn ? 1 : 0));
}

/**
 * Lists every occurrence of a rule strictly after `afterISO` and up to
 * `untilISO` (inclusive), stepping by the rule's frequency.
 */
export function occurrencesBetween(
  rule: { nextDueOn: string; frequency: RecurringFrequency; isActive: boolean; dueDay?: number | null },
  afterISO: string,
  untilISO: string
): string[] {
  if (!rule.isActive) return [];
  const dates: string[] = [];
  let cursor = rule.nextDueOn;
  // Guard against malformed or far-past dates causing an unbounded loop.
  let guard = 0;
  while (cursor <= untilISO && guard < 500) {
    guard += 1;
    if (cursor > afterISO) dates.push(cursor);
    const next = nextDueDate(cursor, rule.frequency, rule.dueDay);
    if (next <= cursor) break;
    cursor = next;
  }
  return dates;
}

/** Sums scheduled recurring income/expense after `afterISO` through `untilISO`. */
export function sumRecurringBetween(
  rules: {
    nextDueOn: string;
    frequency: RecurringFrequency;
    isActive: boolean;
    dueDay?: number | null;
    kind: 'income' | 'expense';
    amount: number;
  }[],
  afterISO: string,
  untilISO: string
): { income: number; expense: number } {
  let income = 0;
  let expense = 0;
  for (const rule of rules) {
    const count = occurrencesBetween(rule, afterISO, untilISO).length;
    if (count === 0) continue;
    if (rule.kind === 'income') income += rule.amount * count;
    else expense += rule.amount * count;
  }
  return { income, expense };
}
