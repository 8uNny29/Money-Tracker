function parseISODate(iso: string): Date {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export interface MonthRange {
  start: string;
  end: string;
  year: number;
  month: number;
}

export function monthRange(offset = 0): MonthRange {
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(base.getFullYear(), base.getMonth() + 1, 0);
  return {
    start: toISODate(base),
    end: toISODate(end),
    year: base.getFullYear(),
    month: base.getMonth(),
  };
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parseISODate(iso));
}

export function formatDayHeading(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(parseISODate(iso));
}

export function formatMonthYear(year: number, month: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month, 1));
}

export function formatMonthName(month: number): string {
  return new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(new Date(2024, month, 1));
}

export function monthOffsetFor(year: number, month: number): number {
  const now = new Date();
  return (year - now.getFullYear()) * 12 + (month - now.getMonth());
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/** Day of month (1-based) for an ISO date. */
export function dayOfMonth(iso: string): number {
  return Number(iso.slice(8, 10));
}

/** First and last day of a specific calendar month (monthIndex 0-based). */
export function monthRangeFor(year: number, monthIndex: number): { start: string; end: string } {
  const start = toISODate(new Date(year, monthIndex, 1));
  const end = toISODate(new Date(year, monthIndex + 1, 0));
  return { start, end };
}
