// Time ranges are inclusive at both ends and anchored at the dataset's
// referenceTime, not at the current time (D4-5, D5-4).
import type {
  ISODateTime,
  TimeRange,
  UtilizationSample,
} from '../../shared/domain/types.ts';

const HOUR_MS = 60 * 60 * 1000;
const RANGE_MS: Record<TimeRange, number> = { '3h': 3 * HOUR_MS, '24h': 24 * HOUR_MS };

export function samplesInRange(
  history: readonly UtilizationSample[],
  referenceTime: ISODateTime | null,
  range: TimeRange,
): UtilizationSample[] {
  if (referenceTime === null) return [];
  const end = Date.parse(referenceTime);
  const start = end - RANGE_MS[range];
  return history.filter(({ at }) => {
    const time = Date.parse(at);
    return time >= start && time <= end;
  });
}
