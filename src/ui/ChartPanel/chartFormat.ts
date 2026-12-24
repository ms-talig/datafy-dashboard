import { formatNumber, formatPercent } from '../../../shared/domain/format.ts';
import type { ISODateTime } from '../../../shared/domain/types.ts';

/** A chart value with its unit, for example "36%" or "1,024 GiB". */
export function formatValue(value: number, unit: string): string {
  return unit === '%' ? formatPercent(value) : `${formatNumber(value)} ${unit}`;
}

const twoDigits = (value: number) => String(value).padStart(2, '0');

/** UTC time of day for the time axis, for example "09:00". */
export function formatTime(at: ISODateTime): string {
  const date = new Date(at);
  return `${twoDigits(date.getUTCHours())}:${twoDigits(date.getUTCMinutes())}`;
}
