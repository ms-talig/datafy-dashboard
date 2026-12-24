import type { ISODateTime } from './types.ts';

/** Shown for every missing value (FR-53). */
export const NOT_AVAILABLE = 'N/A';
export const SIZE_UNIT = 'GiB';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

function parseDate(value: ISODateTime | null): Date | null {
  if (value === null) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const calendarDate = (date: Date) =>
  `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;

const twoDigits = (value: number) => String(value).padStart(2, '0');

/** UTC calendar date, for example "11 Feb 2026" (FR-54). */
export function formatDate(value: ISODateTime | null): string {
  const date = parseDate(value);
  return date ? calendarDate(date) : NOT_AVAILABLE;
}

/** UTC date and time, for example "11 Feb 2026, 09:05 UTC" (FR-54). */
export function formatDateTime(value: ISODateTime | null): string {
  const date = parseDate(value);
  if (!date) return NOT_AVAILABLE;
  return `${calendarDate(date)}, ${twoDigits(date.getUTCHours())}:${twoDigits(date.getUTCMinutes())} UTC`;
}

/** Number with thousands separators, for example "3,000" (FR-55). */
export function formatNumber(value: number | null): string {
  return value === null ? NOT_AVAILABLE : numberFormat.format(value);
}

/**
 * Size as plain text, for example "2,048 GiB" (FR-55). Where the unit is
 * rendered muted, compose `formatNumber` with a separate `SIZE_UNIT` element.
 */
export function formatSize(value: number | null): string {
  return value === null ? NOT_AVAILABLE : `${numberFormat.format(value)} ${SIZE_UNIT}`;
}

/** Percentage, for example "36%" (FR-55). */
export function formatPercent(value: number | null): string {
  return value === null ? NOT_AVAILABLE : `${numberFormat.format(value)}%`;
}
