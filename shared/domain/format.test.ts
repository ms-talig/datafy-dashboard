import { describe, expect, it } from 'vitest';
import {
  NOT_AVAILABLE,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatSize,
} from './format.ts';

describe('formatting (FR-53–FR-55)', () => {
  it('formats dates as UTC calendar dates, whatever the offset of the input', () => {
    expect(formatDate('2026-02-11T23:59:00Z')).toBe('11 Feb 2026');
    expect(formatDate('2026-02-11T23:30:00-05:00')).toBe('12 Feb 2026');
    expect(formatDate('2026-09-01T00:00:00Z')).toBe('1 Sep 2026');
  });

  it('formats timestamps in UTC with the zone stated', () => {
    expect(formatDateTime('2026-02-11T09:05:59Z')).toBe('11 Feb 2026, 09:05 UTC');
  });

  it('uses thousands separators and units', () => {
    expect(formatNumber(3000)).toBe('3,000');
    expect(formatSize(2048)).toBe('2,048 GiB');
    expect(formatPercent(36)).toBe('36%');
    expect(formatPercent(41.27)).toBe('41.3%');
  });

  it('keeps zero distinct from a missing value', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatPercent(0)).toBe('0%');
  });

  it.each([formatDate, formatDateTime, formatNumber, formatSize, formatPercent])(
    '%o shows N/A for null',
    (format) => {
      expect(format(null)).toBe(NOT_AVAILABLE);
    },
  );

  it('shows N/A for an unparsable date', () => {
    expect(formatDate('not a date')).toBe(NOT_AVAILABLE);
  });
});
